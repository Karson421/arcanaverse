import { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import arcanaVerseLogo from '../../assets/arcanaVerse.png';
import { AppContext } from '../../context/AppContextProvider';

function ArcanaVerseLogo() {
  const context = useContext(AppContext);
  const { pathname } = useLocation();

  // Leaving a reading via the logo abandons it; clear session state so the
  // next reading does not silently restore the old spread.
  const handleClick = () => {
    if (pathname === '/fortune') context?.resetReading?.();
  };

  return (
    <div title="Go to home page" className="cursor-pointer">
      <Link
        to="/home"
        target="_self"
        aria-label="Go to home page"
        onClick={handleClick}
        className="inline-block rounded-2xl"
      >
        <img
          src={arcanaVerseLogo}
          className="h-25 mx-auto transition-[filter] duration-300 hover:[filter:drop-shadow(0_0_2em_rgba(100,108,255,0.67))]"
          alt="ArcanaVerse logo"
        />
      </Link>
    </div>
  );
}

export default ArcanaVerseLogo;
