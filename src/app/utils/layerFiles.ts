import { releaseLogo } from './logoFile';
import { releaseModel } from './modelFile';

/** Throws away the files of a saved look that is gone, once no other look has them. */
export function releaseLayerFiles(data: unknown): void { releaseLogo(data); releaseModel(data); }
