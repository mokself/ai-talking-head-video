// @ts-expect-error registerRoot types not resolved under bundler moduleResolution
import { registerRoot } from 'remotion'
import { RemotionRoot } from './Root'

registerRoot(RemotionRoot)
