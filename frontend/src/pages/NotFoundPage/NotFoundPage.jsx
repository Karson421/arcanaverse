import { Link } from 'react-router-dom';
import { SEO_TITLE } from '$/constants/seo';

function NotFoundPage() {
  return (
    <main className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <title>{SEO_TITLE.NOT_FOUND}</title>
      <p
        aria-hidden="true"
        className="text-7xl sm:text-8xl font-extrabold text-[#38243f]"
      >
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold text-[#38243f]">
        Page not found
      </h1>
      <p className="mt-2 mb-8 max-w-md text-[#5a4a62]">
        The page you’re looking for doesn’t exist or has been moved.
      </p>
      <Link to="/home" className="arc-home-link">
        Go home
      </Link>
    </main>
  );
}

export default NotFoundPage;
