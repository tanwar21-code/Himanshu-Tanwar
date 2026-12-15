import { useLayoutEffect, useRef } from "react";
import { InstancedMesh, Matrix4, type Material } from "three";

type XYZ = [number, number, number];

/** Centered linear array, with pitch in bench units. */
export function PartRow({ count, pitch, size, center, material }: {
  count: number;
  pitch: number;
  size: XYZ;
  center: XYZ;
  material: Material;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const row = ref.current!;
    const transform = new Matrix4();
    for (let i = 0; i < count; i++) {
      row.setMatrixAt(i, transform.makeTranslation((i - (count - 1) / 2) * pitch, 0, 0));
    }
    row.instanceMatrix.needsUpdate = true;
    row.computeBoundingSphere();
  }, [count, pitch]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} position={center} material={material} receiveShadow>
      <boxGeometry args={size} />
    </instancedMesh>
  );
}
