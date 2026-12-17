import { FLAVORS, colorHex, sizeIndex, type CakeSpec } from "@/lib/orders";

interface CakeVisual {
  type: CakeSpec["type"] | null;
  size: string | null;
  flavors: string[];
  color: string | null;
  styles: string[];
  inscription: string;
}

function flavorColor(id: string | undefined, key: "sponge" | "cream"): string {
  const f = FLAVORS.find((fl) => fl.id === id);
  return f ? f[key] : "#efe0cc";
}

const BERRY = "#c2556d";

/** Schematic illustration of the cake: layers, coating color and style decorations. */
export function CakePreview({ cake, className }: { cake: CakeVisual; className?: string }) {
  const sponge = flavorColor(cake.flavors[0], "sponge");
  const cream = flavorColor(cake.flavors[1] ?? cake.flavors[0], "cream");
  const coating = colorHex(cake.color);
  const hasBerries = cake.styles.includes("Ягоды");
  const has3d = cake.styles.includes("3D-декор");
  const inscription = cake.styles.includes("Надпись") ? cake.inscription.trim() : "";

  return (
    <div className={`relative flex h-44 items-end justify-center overflow-hidden pb-3 ${className ?? ""}`}>
      {/* Watercolor blobs */}
      {cake.styles.includes("Акварель") && (
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background: `radial-gradient(60px 40px at 22% 30%, ${coating}cc, transparent 70%),
              radial-gradient(50px 36px at 78% 22%, ${BERRY}33, transparent 70%),
              radial-gradient(46px 34px at 60% 60%, ${coating}88, transparent 72%)`,
          }}
        />
      )}

      {cake.type === "cupcakes" ? (
        <Cupcakes count={Math.min(6, sizeIndex("cupcakes", cake.size) + 3)} coating={coating} cream={cream} sponge={sponge} />
      ) : cake.type === "mousse" ? (
        <MousseDome coating={coating} />
      ) : cake.type === "bento" ? (
        <Tier
          width={116}
          height={72}
          top={coating}
          cream={cream}
          sponge={sponge}
          coatShare={0.45}
        />
      ) : cake.type === "classic" ? (
        <ClassicTiers sizeIndex={sizeIndex("classic", cake.size)} coating={coating} cream={cream} sponge={sponge} />
      ) : (
        <div className="mb-6 text-sm text-muted-foreground">Выберите тип десерта</div>
      )}

      {/* Decorations sit above the top tier */}
      {cake.type && (hasBerries || has3d) && (
        <div className="absolute bottom-[104px] flex items-end gap-1.5">
          {hasBerries && (
            <>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: BERRY }} />
              <span className="h-3.5 w-3.5 rounded-full" style={{ background: BERRY }} />
              <span className="h-2 w-2 rounded-full" style={{ background: BERRY, opacity: 0.8 }} />
            </>
          )}
          {has3d && (
            <span
              className="ml-1 h-4 w-1.5 rounded-sm"
              style={{ background: "#6b4636", transform: "rotate(14deg)" }}
            />
          )}
        </div>
      )}

      {inscription && cake.type && (
        <div className="absolute bottom-5 max-w-[80%] text-center font-display text-sm font-semibold text-[#4a3226] drop-shadow-sm">
          {inscription}
        </div>
      )}

      {/* Plate */}
      <div className="absolute bottom-0 h-2.5 w-4/5 rounded-full bg-[#e5d5bd]" />
    </div>
  );
}

function Tier({
  width,
  height,
  top,
  cream,
  sponge,
  coatShare = 0,
}: {
  width: number;
  height: number;
  top: string;
  cream: string;
  sponge: string;
  coatShare?: number;
}) {
  return (
    <div
      className="relative rounded-lg shadow-sm transition-all duration-300"
      style={{
        width,
        height,
        background: `linear-gradient(to bottom, ${top} 0%, ${top} ${coatShare}%, ${cream} ${coatShare}%, ${cream} 72%, ${sponge} 72%)`,
      }}
    />
  );
}

function ClassicTiers({
  sizeIndex,
  coating,
  cream,
  sponge,
}: {
  sizeIndex: number;
  coating: string;
  cream: string;
  sponge: string;
}) {
  const tiers = Math.min(4, Math.max(1, sizeIndex + 1));
  return (
    <div className="relative z-10 flex flex-col items-center">
      {Array.from({ length: tiers }, (_, i) => {
        const isTop = i === tiers - 1;
        return (
          <Tier
            key={i}
            width={150 - i * 26}
            height={26}
            top={coating}
            cream={cream}
            sponge={sponge}
            coatShare={isTop ? 0.5 : 0.22}
          />
        );
      })}
    </div>
  );
}

function MousseDome({ coating }: { coating: string }) {
  return (
    <div className="relative z-10 flex flex-col items-center">
      <div
        className="h-20 w-36 rounded-t-full shadow-sm transition-all duration-300"
        style={{ background: `linear-gradient(160deg, ${coating} 55%, ${coating}dd 100%)` }}
      />
      <div className="h-3 w-40 rounded-b-xl" style={{ background: `${coating}cc` }} />
    </div>
  );
}

function Cupcakes({
  count,
  coating,
  cream,
  sponge,
}: {
  count: number;
  coating: string;
  cream: string;
  sponge: string;
}) {
  return (
    <div className="relative z-10 flex items-end gap-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col items-center">
          <div className="h-4 w-7 rounded-full" style={{ background: cream, border: `1px solid ${sponge}55` }} />
          <div
            className="h-6 w-6 rounded-b-lg transition-all duration-300"
            style={{ background: coating }}
          />
        </div>
      ))}
    </div>
  );
}
