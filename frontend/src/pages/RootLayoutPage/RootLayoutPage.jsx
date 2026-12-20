import { useContext } from 'react';
import { AppContext } from '../../context/AppContextProvider';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Box, Flex } from 'gestalt';

import ArcanaVerseLogo from '../../components/ArcanaVerseLogo';
import UserAvatarButton from '../../components/UserAvatarButton/UserAvatarButton';

function RootLayoutPage() {
  const { isLoggedIn, isModalOpen, setIsModalOpen } = useContext(AppContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <Flex
      alignItems="center"
      justifyContent="start"
      direction="column"
      height="100dvh"
    >
      <UserAvatarButton />
      <Box marginBottom={5}>
        <ArcanaVerseLogo />
      </Box>
      <Flex alignItems="center" justifyContent="start" direction="column">
        {isLoggedIn && !isModalOpen && pathname === '/home' && (
          <nav
            aria-label="Demo shortcuts"
            style={{ textAlign: 'center', marginBottom: 20 }}
          >
            {['gallery', 'daily'].map((destination) => (
              <button
                key={destination}
                onClick={() =>
                  destination === 'gallery'
                    ? navigate('/gallery')
                    : setIsModalOpen(true)
                }
                style={{
                  margin: 4,
                  padding: '12px 20px',
                  borderRadius: 30,
                  background: '#362a46',
                  color: '#fff7e8',
                  cursor: 'pointer',
                }}
              >
                {destination === 'gallery' ? 'Card gallery' : 'Daily fortune'}
              </button>
            ))}
          </nav>
        )}
        <Outlet />
      </Flex>
    </Flex>
  );
}

export default RootLayoutPage;
