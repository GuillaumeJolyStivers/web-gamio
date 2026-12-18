export interface PiperPhonemizeModule {
  callMain(args: string[]): number;
}
export function createPiperPhonemize(o: {
  print?: (s: string) => void;
  printErr?: (s: string) => void;
  locateFile?: (url: string) => string;
}): Promise<PiperPhonemizeModule>;
