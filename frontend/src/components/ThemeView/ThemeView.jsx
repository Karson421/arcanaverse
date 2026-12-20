import { Flex } from 'gestalt';
import { useState, useEffect, useCallback } from 'react';
import ThemeCard from '../ThemeCard';
import ThemeDescription from '../ThemeDescription/ThemeDescription';
import { API_CONFIG } from '../../constants/config';
import apiClient from '../../utils/apiClient';
import { Swiper, SwiperSlide } from 'swiper/react';
// Import Swiper modules
import { A11y, Navigation, Pagination } from 'swiper/modules';
// Import Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import './ThemeView.css';

// Hardcoded themes as fallback
const hardcodedThemes = [
  {
    id: 1,
    name: 'general',
    image: 'icons/general.png',
    description:
      'Embrace your optimism and strive for fulfilment, but stay open to new experiences along your journey.',
  },
  {
    id: 2,
    name: 'love',
    image: 'icons/love.png',
    description:
      'Open your heart to deep emotional connections, and reflect on current feelings or new romantic beginnings.',
  },
  {
    id: 3,
    name: 'finance',
    image: 'icons/finance.png',
    description:
      'Evaluate your financial habits with an eye on long-term security, and consider how ambition and stability align.',
  },
  {
    id: 4,
    name: 'career',
    image: 'icons/career.png',
    description:
      'Discover your unique strengths and explore what drives your ambition, building clarity in your career direction.',
  },
  {
    id: 5,
    name: 'relationships',
    image: 'icons/relationships.png',
    description:
      'Reflect on how you connect with those around you, and consider ways to nurture and grow your personal bonds.',
  },
  {
    id: 6,
    name: 'health',
    image: 'icons/health.png',
    description:
      'Tune into your body and emotions, and explore how balance and mindful habits shape your overall well-being.',
  },
  {
    id: 7,
    name: 'decisions',
    image: 'icons/decisions.png',
    description:
      "Gain clarity and confidence when facing life's turning points, and uncover what truly aligns with your path.",
  },
  {
    id: 8,
    name: 'travel',
    image: 'icons/travel.png',
    description:
      'Explore new environments and shifting paths, and reflect on how movement and change inspire transformation.',
  },
];

function ThemeView() {
  const defaultTheme = {
    id: 0,
    name: 'Explore the themes',
    image: null,
    description: 'Choose a theme to start your reading.',
  };

  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedTheme, setSelectedTheme] = useState(defaultTheme);

  const handleThemeHover = useCallback((theme) => {
    setSelectedTheme(theme);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchThemes = async () => {
      if (!API_CONFIG.USE_API_THEMES) {
        setThemes(hardcodedThemes);
        return;
      }

      setLoading(true);
      try {
        // Using apiClient instead of direct axios calls
        const response = await apiClient.get(API_CONFIG.ENDPOINTS.THEMES);
        if (cancelled) return;

        // Map API response to format compatible with the component
        const apiThemes = response.data.map((theme) => ({
          id: theme.id,
          name: theme.name,
          image: theme.imageSource,
          description: theme.description,
        }));
        setThemes(apiThemes);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        console.error('Error fetching themes:', err);
        setError('Themes could not be loaded right now.');
        setThemes(hardcodedThemes);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchThemes();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <>
      <Flex
        alignItems="center"
        justifyContent="center"
        direction="column"
        gap={6}
      >
        {/* Display loading state or error message */}
        {loading && (
          <p role="status" className="theme-status">
            Loading themes...
          </p>
        )}
        {error && (
          <div role="alert" className="theme-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          </div>
        )}

        <div className="swiper-container w-full md:max-w-[880px] lg:max-w-[1100px] px-4">
          {themes.length > 0 && (
            <Swiper
              modules={[A11y, Navigation, Pagination]}
              a11y={{ enabled: true }}
              navigation={true}
              pagination={{ clickable: true }}
              slidesPerView={1}
              spaceBetween={10}
              speed={
                window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
                  ? 0
                  : 300
              }
              loop={themes.length > 5}
              watchOverflow
              initialSlide={0}
              className="py-4"
              breakpoints={{
                768: {
                  slidesPerView: 4,
                  spaceBetween: 5,
                },
                1024: {
                  slidesPerView: 5,
                  spaceBetween: 10,
                },
              }}
            >
              {themes.map((theme) => (
                <SwiperSlide
                  key={theme.id}
                  className="flex items-center justify-center"
                >
                  <ThemeCard
                    theme={theme}
                    onHover={handleThemeHover}
                    disabled={!!error || loading}
                  />
                </SwiperSlide>
              ))}
            </Swiper>
          )}
        </div>
        {/* Show description for the currently selected or hovered theme */}
        <ThemeDescription theme={selectedTheme} />
      </Flex>
    </>
  );
}

export default ThemeView;
