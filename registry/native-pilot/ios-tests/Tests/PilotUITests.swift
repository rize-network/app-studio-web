import UIKit
import XCTest

final class PilotUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "dev.appstudio.pilotqa")

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
        app.launch()
        XCTAssertTrue(app.buttons["Sign-in screen"].waitForExistence(timeout: 15))
    }

    func testSignInValidatesAndSubmits() {
        let signIn = app.buttons["Sign in"]
        let email = app.textFields["Email"]
        let password = app.secureTextFields["Password"]
        XCTAssertTrue(email.exists)
        XCTAssertTrue(password.exists)
        signIn.tap()
        XCTAssertTrue(app.staticTexts["Enter a valid email address and password."]
            .waitForExistence(timeout: 5))

        email.tap()
        // Drive the start of the address at a keyboard pace and verify that
        // controlled updates keep both the focus and the typed characters.
        for character in "pilot" {
            email.typeText(String(character))
        }
        XCTAssertEqual(email.value as? String, "pilot")
        email.typeText("@example.test")
        XCTAssertEqual(email.value as? String, "pilot@example.test")
        password.tap()
        password.typeText("pilot-example-only")
        signIn.tap()
        XCTAssertTrue(app.staticTexts["Sign-in failed. Please try again."]
            .waitForExistence(timeout: 5))
        XCTAssertTrue(signIn.isEnabled)
        attach("sign-in-rejected")
    }

    func testSettingsRetainsNotificationsAcrossThemes() throws {
        app.buttons["Settings screen"].tap()
        let notifications = app.switches["Notifications"]
        XCTAssertTrue(notifications.waitForExistence(timeout: 5))
        XCTAssertEqual(notifications.value as? String, "0")
        let canvas = CGPoint(x: app.frame.minX + 3, y: app.frame.midY)
        try assertPixel(at: canvas, [245, 245, 245])

        notifications.tap()
        XCTAssertEqual(notifications.value as? String, "1")
        chooseAppearance(from: "Light", to: "Dark")
        try assertPixel(at: canvas, [21, 21, 21])
        XCTAssertEqual(notifications.value as? String, "1")
        attach("settings-dark")

        chooseAppearance(from: "Dark", to: "Light")
        try assertPixel(at: canvas, [245, 245, 245])
        XCTAssertEqual(notifications.value as? String, "1")
        attach("settings-light")
    }

    func testComponentsExposeStatesAndBehaviors() throws {
        app.buttons["Components screen"].tap()
        let updates = named("Product updates")
        let requiredNotices = named("Required notices")
        let mixed = named("Select all reports")
        XCTAssertTrue(updates.waitForExistence(timeout: 5))
        XCTAssertTrue(state(of: updates).contains("unchecked"))
        XCTAssertTrue(state(of: mixed).contains("mixed"))
        XCTAssertTrue(state(of: requiredNotices).contains("checked"))
        XCTAssertFalse(requiredNotices.isEnabled)
        updates.tap()
        XCTAssertTrue(state(of: updates).contains("checked"))

        XCTAssertTrue(named("Details").isSelected)
        named("Activity").tap()
        XCTAssertTrue(named("Activity").isSelected)
        XCTAssertTrue(app.staticTexts["Recent activity"].waitForExistence(timeout: 5))

        let fallback = app.staticTexts.matching(identifier: "AS").firstMatch
        XCTAssertTrue(fallback.waitForExistence(timeout: 5))
        let avatarCenter = CGPoint(x: fallback.frame.midX, y: fallback.frame.midY)
        app.buttons["Load avatar"].tap()
        XCTAssertTrue(fallback.waitForNonExistence(timeout: 5))
        try assertPixel(at: avatarCenter, [38, 79, 177])

        let review = app.buttons["Review settings"]
        review.tap()
        let title = app.staticTexts.matching(identifier: "Review changes").firstMatch
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        app.staticTexts.matching(identifier: "Review these settings before closing.").firstMatch.tap()
        XCTAssertTrue(title.exists)
        attach("components-open-modal")
        app.buttons["Close review"].tap()
        XCTAssertTrue(title.waitForNonExistence(timeout: 5))
        XCTAssertTrue(review.isHittable)
    }

    private func named(_ label: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    private func state(of element: XCUIElement) -> [String] {
        (element.value as? String ?? "")
            .split(separator: ",")
            .map { $0.trimmingCharacters(in: .whitespaces) }
    }

    private func chooseAppearance(from current: String, to next: String) {
        let picker = named("Appearance")
        XCTAssertTrue(picker.waitForExistence(timeout: 5))
        XCTAssertEqual(picker.value as? String, current)
        picker.tap()
        let option = app.buttons[next]
        XCTAssertTrue(option.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons[current].isSelected)
        option.tap()
        let changed = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "value == %@", next),
            object: picker
        )
        XCTAssertEqual(XCTWaiter.wait(for: [changed], timeout: 5), .completed)
    }

    private func attach(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    private func assertPixel(at point: CGPoint, _ expected: [UInt8]) throws {
        let image = try XCTUnwrap(app.screenshot().image.cgImage)
        let frame = app.frame
        let x = (point.x - frame.minX) / frame.width * CGFloat(image.width)
        let y = (point.y - frame.minY) / frame.height * CGFloat(image.height)
        let pixel = try XCTUnwrap(image.cropping(to: CGRect(
            x: x.rounded(.down), y: y.rounded(.down), width: 1, height: 1
        )))
        let colorSpace = try XCTUnwrap(CGColorSpace(name: CGColorSpace.sRGB))
        var rgba = [UInt8](repeating: 0, count: 4)
        try rgba.withUnsafeMutableBytes { bytes in
            let context = try XCTUnwrap(CGContext(
                data: bytes.baseAddress, width: 1, height: 1,
                bitsPerComponent: 8, bytesPerRow: 4, space: colorSpace,
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ))
            context.draw(pixel, in: CGRect(x: 0, y: 0, width: 1, height: 1))
        }
        for (actual, wanted) in zip(rgba, expected) {
            XCTAssertLessThanOrEqual(abs(Int(actual) - Int(wanted)), 3, "Pixel at \(point) is \(rgba)")
        }
    }
}
