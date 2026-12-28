/**
 * The rubber stamps' ink, as an SVG filter: the drawing it is set on is speckled with small holes
 * and its edges waver, as a stamp prints. `seed` gives each stamp its own holes.
 */
export function StampInkFilter({ id, seed }: { id: string; seed: number }) {
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.9"
        numOctaves={2}
        seed={seed}
        result="noise"
      />
      <feColorMatrix
        in="noise"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.45"
        result="holes"
      />
      <feComposite in="SourceGraphic" in2="holes" operator="in" result="speckled" />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.035"
        numOctaves={2}
        seed={3}
        result="warp"
      />
      <feDisplacementMap in="speckled" in2="warp" scale="3.5" />
    </filter>
  );
}
