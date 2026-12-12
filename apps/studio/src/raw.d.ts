// The text of a file, imported with `?raw`, as the build of the studio gives it.
declare module "*.lcl?raw" {
  const text: string;
  export default text;
}
declare module "*.lcl.xml?raw" {
  const text: string;
  export default text;
}
