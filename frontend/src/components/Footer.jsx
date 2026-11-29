import { CLINIC } from '../config/clinic.js';
import { Logo } from './Header.jsx';
import Icon from './Icon.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Logo />
        <span><Icon name="phone" size={18} /> {CLINIC.phone}</span>
        <span><Icon name="pin" size={18} /> {CLINIC.address}</span>
        <span><Icon name="clock" size={18} /> {CLINIC.hours}</span>
      </div>
      <p className="footer-lgpd">Política de Privacidade (LGPD)</p>
    </footer>
  );
}
