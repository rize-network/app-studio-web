const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

const startup = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`;

const sceneDelegate = `
class PilotSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let delegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = delegate.reactNativeFactory else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    delegate.window = window
    var options = delegate.reactNativeLaunchOptions
    if let context = connectionOptions.urlContexts.first {
      options[.url] = context.url
      options[.sourceApplication] = context.options.sourceApplication
    }
    factory.startReactNative(withModuleName: "main", in: window, launchOptions: options)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    let application = UIApplication.shared
    guard let delegate = application.delegate as? AppDelegate else { return }
    for context in contexts {
      var options: [UIApplication.OpenURLOptionsKey: Any] = [
        .openInPlace: context.options.openInPlace
      ]
      options[.sourceApplication] = context.options.sourceApplication
      options[.annotation] = context.options.annotation
      _ = delegate.application(application, open: context.url, options: options)
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    let application = UIApplication.shared
    _ = (application.delegate as? AppDelegate)?.application(
      application, continue: userActivity, restorationHandler: { _ in }
    )
  }
}
`;

module.exports = function withSceneLifecycle(config) {
  config = withInfoPlist(config, (config) => {
    config.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'App Studio pilot',
            UISceneDelegateClassName:
              '$(PRODUCT_MODULE_NAME).PilotSceneDelegate',
          },
        ],
      },
    };
    return config;
  });

  return withAppDelegate(config, (config) => {
    const { contents, language } = config.modResults;
    if (contents.includes('class PilotSceneDelegate:')) return config;
    const window = '  var window: UIWindow?';
    if (
      language !== 'swift' ||
      !contents.includes(startup) ||
      !contents.includes(window)
    ) {
      throw new Error(
        'The pilot requires the Expo 56 Swift AppDelegate template.'
      );
    }
    config.modResults.contents =
      contents
        .replace(
          window,
          window +
            '\n  var reactNativeLaunchOptions: [UIApplication.LaunchOptionsKey: Any] = [:]'
        )
        .replace(
          startup,
          '    reactNativeLaunchOptions = launchOptions ?? [:]'
        ) + sceneDelegate;
    return config;
  });
};
