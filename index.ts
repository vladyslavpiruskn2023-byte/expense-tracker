import { registerRootComponent } from 'expo';

// Фонова задача має бути визначена на верхньому рівні, до рендеру React
import './src/notifications/backgroundTask';
import App from './App';

registerRootComponent(App);
