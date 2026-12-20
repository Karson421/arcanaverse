import { useEffect, useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Sticky,
  FixedZIndex,
  Dropdown,
  CompositeZIndex,
} from 'gestalt';
import { AppContext } from '$/context/AppContextProvider';

function UserAvatarButton() {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const PAGE_HEADER_ZINDEX = new FixedZIndex(10);

  const { userProfile, isLoggedIn, logout, setIsModalOpen, resetReading } =
    useContext(AppContext);

  useEffect(() => {
    setOpen(false);
  }, []);

  const handleAvatarButtonClick = () => {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleSelect = ({ item }) => {
    setOpen(false);

    switch (item.value) {
      case 'home':
        resetReading?.();
        navigate('/');
        break;
      case 'profile':
        resetReading?.();
        navigate('/user-info-input');
        break;
      case 'daily-fortune':
        resetReading?.();
        setIsModalOpen(true);
        navigate('/');
        break;
      case 'card-gallery':
        resetReading?.();
        navigate('/gallery');
        break;
      case 'logout':
        logout();
        break;
      default:
        break;
    }
  };

  return (
    <Sticky top={0}>
      <div className="w-screen flex justify-end pt-4 pr-6">
        {isLoggedIn ? (
          <div className="hover:opacity-80 transition-opacity">
            <button
              className="bg-transparent border-0 p-0 m-0 cursor-pointer flex items-center justify-center rounded-full"
              style={{ minWidth: 44, minHeight: 44 }}
              onClick={handleAvatarButtonClick}
              aria-label="User menu"
              aria-haspopup="menu"
              aria-expanded={open}
              type="button"
              ref={anchorRef}
            >
              <Avatar
                name={userProfile?.displayName || 'User'}
                size="sm"
                outline
              />
            </button>
          </div>
        ) : (
          <div className="w-8 h-8"></div> // empty placeholder for replacing useravatarbutton's location when not logged in
        )}
        {isLoggedIn && open && (
          <Dropdown
            anchor={anchorRef.current}
            id="user-dropdown"
            onDismiss={() => setOpen(false)}
            zIndex={new CompositeZIndex([PAGE_HEADER_ZINDEX])}
            idealDirection="bottom"
          >
            <Dropdown.Item
              onSelect={handleSelect}
              option={{ value: 'home', label: 'Home' }}
            />
            <Dropdown.Item
              onSelect={handleSelect}
              option={{ value: 'profile', label: 'Profile' }}
            />
            <Dropdown.Item
              onSelect={handleSelect}
              option={{ value: 'daily-fortune', label: 'Daily Fortune' }}
            />
            <Dropdown.Item
              onSelect={handleSelect}
              option={{ value: 'card-gallery', label: 'Card Gallery' }}
            />
            <Dropdown.Item
              onSelect={handleSelect}
              option={{ value: 'logout', label: 'Logout' }}
            />
          </Dropdown>
        )}
      </div>
    </Sticky>
  );
}

export default UserAvatarButton;
