import React, {
  ReactNode,
  createContext,
  useContext,
  useState,
  useMemo,
} from 'react';
import { ResponsiveProvider, ThemeProvider } from 'app-studio';
import { HelmetProvider } from 'react-helmet-async';
import { GoogleFontProvider } from 'src/providers/GoogleFontProvider';
import { RouterProvider } from 'src/providers/Router';

interface ThemeModeContextType {
  mode: 'light' | 'dark';
  toggleThemeMode: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextType | undefined>(
  undefined
);

export const useThemeActions = () => {
  const context = useContext(ThemeModeContext);
  if (!context)
    throw new Error('useThemeActions must be used within a ThemeModeProvider');
  return context;
};

interface WrapperProps {
  children: ReactNode;
  location?: string;
}

const Wrapper: React.FC<WrapperProps> = ({ children, location }) => {
  const [mode, setMode] = useState<'light' | 'dark'>('light');

  const themeModeValue = useMemo(
    () => ({
      mode,
      toggleThemeMode: () =>
        setMode((prev) => (prev === 'light' ? 'dark' : 'light')),
    }),
    [mode]
  );

  return (
    <ThemeModeContext.Provider value={themeModeValue}>
      <HelmetProvider>
        <GoogleFontProvider>
          <ThemeProvider
            mode={mode}
            theme={{
              primary: 'color-blue-700',
              secondary: 'color-purple-500',
            }}
            data-theme={mode}
          >
            <ResponsiveProvider
              breakpoints={{
                xs: 0,
                sm: 640,
                md: 768,
                lg: 1024,
                xl: 1280,
              }}
              devices={{
                mobile: ['xs'],
                tablet: ['sm', 'md'],
                desktop: ['lg', 'xl'],
              }}
            >
              <RouterProvider location={location}>{children}</RouterProvider>
            </ResponsiveProvider>
          </ThemeProvider>
        </GoogleFontProvider>
      </HelmetProvider>
    </ThemeModeContext.Provider>
  );
};

export default Wrapper;
