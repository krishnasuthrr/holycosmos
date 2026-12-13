import { StatusMessageState } from '../components/StatusState';

export function NotFound() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
      <StatusMessageState
        variant="not-found"
        title="Coordinates Not Found"
        message="This sector of the cosmos hasn't been charted. Return to the gallery or home page to continue exploring."
        backTo="/gallery"
        backLabel="Explore Gallery"
      />
    </section>
  );
}
