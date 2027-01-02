/**
 * The 3D stage of an embedded systems lesson: a part of the kit, edge to edge
 * at the top of the widget, driven by the widget's own state. The
 * description says what the scene shows, for who does not see the canvas.
 */
import type { PartProps } from '../../three/types';
import Viewer from '../../three/core/Viewer';
import './embarcados.css';

export interface PalcoProps {
  part: string;
  props?: PartProps;
  label: string;
  description: string;
  poster?: string;
  height?: number;
  /** Caption under the scene: what to look at. */
  caption?: string;
}

export default function Palco({
  part,
  props,
  label,
  description,
  poster,
  height = 380,
  caption,
}: PalcoProps) {
  return (
    <div className="emb__palco">
      <Viewer
        part={part}
        props={props}
        height={height}
        label={label}
        description={description}
        poster={poster}
        controls={false}
      />
      {caption && (
        <p className="emb__palco-legenda" aria-live="off">
          {caption}
        </p>
      )}
    </div>
  );
}
