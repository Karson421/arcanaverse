import PropTypes from 'prop-types';

function ThemeDescription({ theme }) {
  const formattedThemeName =
    theme.name.charAt(0).toUpperCase() + theme.name.slice(1);
  return (
    <div
      className="w-full max-w-2xl min-w-0 overflow-hidden shadow-md rounded-xl"
      style={{ backgroundColor: '#FFFBEF' }}
    >
      <div className="px-3 py-2">
        <div className="flex items-center gap-4 px-3 sm:px-4">
          <div className="w-2 h-2 rounded-full bg-orange-300 shrink-0 self-start mt-7" />
          <div className="min-w-0 flex-1">
            <div className="text-[#261060] font-bold text-xl pt-2 mb-2">
              {formattedThemeName}
            </div>
            <hr className="mb-2 border-gray-400 opacity-40" />
            <p className="mb-2 text-[#261060] text-base overflow-hidden text-ellipsis line-clamp-3 break-words">
              {theme.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

ThemeDescription.propTypes = {
  theme: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string.isRequired,
    image: PropTypes.string,
    description: PropTypes.string,
  }).isRequired,
};

export default ThemeDescription;
