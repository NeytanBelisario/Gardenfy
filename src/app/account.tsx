import React, { useEffect } from 'react';

import { openProfileSheet } from '../components/shell/shellUiStore';
import ProfileScreen from './profile';

/** Entry point for the Google return and external links: opens the account panel over Meu espaço. */
export default function AccountRoute() {
  useEffect(() => { openProfileSheet('account'); }, []);
  return <ProfileScreen />;
}
