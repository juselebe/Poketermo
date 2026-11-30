import './styles.css';
import { PoketermoApp } from './ui/uiManager';

const root = document.getElementById('app');
if (!root) {
  throw new Error('No se encontró el elemento raíz #app');
}

new PoketermoApp(root);
