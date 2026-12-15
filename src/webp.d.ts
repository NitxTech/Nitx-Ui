// The package build embeds imported .webp files as data URLs (see tsup.config.ts).
// Storybook runs on Next.js, which turns them into an object with a `src`.
declare module "*.webp" {
  const content: string | { src: string };
  export default content;
}
