/**
 * AgriMap AI Mobile Entry Point
 * Polygon GIS AI-powered agricultural mobile application
 */
import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);