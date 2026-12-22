import React from 'react';
import { Button } from '../../Button/Button';
import { Text, View } from 'app-studio';
import { CookieConsent } from '../CookieConsent';

/**
 * Default CookieConsent example
 */
export const DefaultCookieConsent = () => {
  // State to control visibility for demo purposes
  const [showConsent, setShowConsent] = React.useState(false);

  // Reset cookie consent to show the banner
  const handleShowConsent = () => {
    // Clear localStorage to simulate a new visit (web only).
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('app-studio-cookie-consent');
      localStorage.removeItem('app-studio-cookie-consent-expires');
    }
    setShowConsent(true);
  };

  return (
    <View width="100%" maxWidth={600}>
      <Text marginBottom={16}>The banner opens at the bottom of the page.</Text>

      <Button onClick={handleShowConsent}>Show the cookie banner</Button>

      {showConsent && (
        <CookieConsent
          onAccept={() => setShowConsent(false)}
          onCustomize={() => alert('Open your preferences here')}
        />
      )}
    </View>
  );
};
