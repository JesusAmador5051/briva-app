import AppNavigator from './src/navigation/AppNavigator';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as AuthSession from 'expo-auth-session';


export default function App() {
  console.log(AuthSession.makeRedirectUri());  
  return (
    <SafeAreaProvider>
      

      <AppNavigator />
    </SafeAreaProvider>
  );
}