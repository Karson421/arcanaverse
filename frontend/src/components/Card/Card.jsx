import './Card.css';
import PropTypes from 'prop-types';
import React from 'react';

function showFallback(event) {
  const image = event.currentTarget;
  if (image.getAttribute('src') !== '/defaultBackCard.png')
    image.src = '/defaultBackCard.png';
}
const Card = ({
  frontImage,
  backImage,
  disabled,
  description,
  name,
  isShowFront,
  cardNumber,
}) => {
  return (
    <div
      className={`tarot-card ${isShowFront ? 'flipped' : ''} ${disabled ? 'disabled' : ''} ${isShowFront ? 'no-flip-back' : ''}`}
    >
      <div className="tarot-card-inner">
        <div className="tarot-card-back">
          <img onError={showFallback} src={backImage} alt="Tarot Card Back" />
        </div>
        <div className="tarot-card-front">
          <img
            onError={showFallback}
            src={frontImage}
            alt={name || 'Tarot Card Front'}
          />
          {description && (
            <div className="tarot-card-description">
              <h3>{name}</h3>
              <p>{description}</p>
            </div>
          )}
        </div>
        {isShowFront && cardNumber != null && (
          <div className="card-number">{cardNumber}</div>
        )}
      </div>
    </div>
  );
};

Card.propTypes = {
  frontImage: PropTypes.string,
  backImage: PropTypes.string,
  disabled: PropTypes.bool,
  description: PropTypes.string,
  name: PropTypes.string,
  isShowFront: PropTypes.bool,
  cardNumber: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};

Card.defaultProps = {
  frontImage: null,
  backImage: null,
  disabled: false,
  description: '',
  name: '',
};

export default Card;
