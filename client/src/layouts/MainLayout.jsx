/**
 * UNCOVER - Primary Cosmic Page Layout
 */

import Navbar from '../components/common/Navbar.jsx';
import Footer from '../components/common/Footer.jsx';
import { StarfieldBackdrop } from '../assets/CosmicIllustrations.jsx';

export default function MainLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <StarfieldBackdrop />
      <Navbar />
      <main style={{ flex: 1, position: 'relative', zIndex: 2 }}>{children}</main>
      <Footer />
    </div>
  );
}
