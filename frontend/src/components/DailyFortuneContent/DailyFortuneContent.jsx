import PropTypes from 'prop-types';
import './DailyFortuneContent.css';

const colorMap = {
  Red: '#FF0000',
  Blue: '#0000FF',
  Green: '#008000',
  Yellow: '#FFD700',
  Orange: '#FFA500',
  Pink: '#FFC0CB',
  Navy: '#000080',
  'Lime Green': '#32CD32',
  'Baby Pink': '#F4C2C2',
  Coral: '#FF7F50',
  Gray: '#808080',
  Khaki: '#F0E68C',
  Beige: '#F5F5DC',
  Brown: '#A52A2A',
  Mint: '#98FF98',
  Lavender: '#E6E6FA',
  Purple: '#800080',
  Black: '#000000',
  White: '#FFFFFF',
};

function formatUpdatedAt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function DailyFortuneContent({
  loading,
  error,
  dailyFortune,
  onClick,
  onRetry,
}) {
  const updatedAt = formatUpdatedAt(dailyFortune?.createdAt);
  return (
    <section className="daily-fortune" aria-labelledby="daily-fortune-title">
      <h1 id="daily-fortune-title">Daily Fortune</h1>

      {error ? (
        <>
          <p role="alert" className="daily-fortune-status">
            {error}
          </p>
          {onRetry && (
            <button
              type="button"
              className="daily-fortune-retry"
              onClick={onRetry}
            >
              Try again
            </button>
          )}
        </>
      ) : dailyFortune && !loading ? (
        <div className="fortune-card">
          <div className="fortune-main">
            <div className="fortune-block">
              <div className="fortune-label">Your lucky number</div>
              <div className="fortune-number">{dailyFortune.luckyNumber}</div>
            </div>

            <div className="fortune-block">
              <div className="fortune-label">Your lucky colour</div>
              <div className="fortune-color-line">
                <span
                  className="color-swatch"
                  style={{
                    backgroundColor:
                      colorMap[dailyFortune.luckyColor] || '#FFC0CB',
                  }}
                ></span>
                <span className="fortune-color-name">
                  {dailyFortune.luckyColor}
                </span>
              </div>
            </div>
          </div>
          <div className="fortune-advice">
            <div className="fortune-label">Piece of advice:</div>
            <p>{dailyFortune.advice}</p>
          </div>
          {updatedAt && (
            <p className="fortune-updated">
              <time dateTime={dailyFortune.createdAt}>Updated {updatedAt}</time>
            </p>
          )}
        </div>
      ) : (
        <p role="status" className="daily-fortune-status">
          Loading your daily fortune...
        </p>
      )}

      <button className="daily-fortune-button" type="button" onClick={onClick}>
        Start Reading
      </button>
    </section>
  );
}

DailyFortuneContent.propTypes = {
  onClick: PropTypes.func.isRequired,
  onRetry: PropTypes.func,
  loading: PropTypes.bool,
  error: PropTypes.string,
  dailyFortune: PropTypes.shape({
    luckyColor: PropTypes.string.isRequired,
    luckyNumber: PropTypes.number.isRequired,
    advice: PropTypes.string.isRequired,
    createdAt: PropTypes.string,
  }),
};

export default DailyFortuneContent;
