import { useContext } from 'react';
import { AppContext } from '$/context/AppContextProvider';
import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';

function AuthRoute({ children }) {
  const { isLoggedIn } = useContext(AppContext);
  const location = useLocation();

  if (!isLoggedIn) {
    return (
      <Navigate
        to="/home"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return children;
}
export default AuthRoute;

AuthRoute.propTypes = {
  children: PropTypes.node.isRequired,
};
