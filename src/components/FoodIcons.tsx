import { useId } from 'react';
import { getSauce, getSinker, getSnack, getTea, getTopping } from '../game/catalog';
import type { OrderRecipe, SauceId, SinkerId, SnackId, TeaId, ToppingId } from '../game/types';

export function BobaCupSvg({
  tea,
  sinker,
  ice,
  swirlProgress = 1,
  sealed = true,
  fillLevel = 0.85,
  size = 44,
}: {
  tea: TeaId | null;
  sinker: SinkerId | null;
  ice: boolean;
  swirlProgress?: number;
  sealed?: boolean;
  fillLevel?: number;
  size?: number;
}) {
  const clipId = `cup-${useId()}`;
  const teaDef = tea ? getTea(tea) : null;
  const sinkerDef = sinker ? getSinker(sinker) : null;
  const clampedFill = Math.max(0, Math.min(1, fillLevel));
  const liquidTop = 58 - clampedFill * 34;

  return (
    <svg width={size} height={size} viewBox="0 0 64 68" className="shrink-0 overflow-visible">
      {/* Straw */}
      {sealed && (
        <path
          d="M34 4 L40 4 L35 34 L29 34 Z"
          fill="#EC4C3B"
          stroke="var(--cafe-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {/* Cup glass outline clip */}
      <defs>
        <clipPath id={clipId}>
          <path d="M16 20 L48 20 L43 58 Q32 61 21 58 Z" />
        </clipPath>
      </defs>

      {/* Glass background */}
      <path
        d="M16 20 L48 20 L43 58 Q32 61 21 58 Z"
        fill="rgba(255, 253, 242, 0.72)"
        stroke="var(--cafe-ink)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Liquid inside */}
      <g clipPath={`url(#${clipId})`}>
        {teaDef && clampedFill > 0.02 && (
          <>
            <rect x="14" y={liquidTop} width="36" height={62 - liquidTop} fill={teaDef.color} />
            {/* Brown-sugar tiger stripe swirls */}
            {swirlProgress > 0.1 && (
              <g opacity={Math.min(1, swirlProgress)}>
                <path
                  d={`M19 ${liquidTop + 6} Q29 ${liquidTop + 18} 21 ${Math.min(55, liquidTop + 28)}`}
                  fill="none"
                  stroke={teaDef.stripeColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d={`M43 ${liquidTop + 8} Q33 ${liquidTop + 22} 41 ${Math.min(55, liquidTop + 31)}`}
                  fill="none"
                  stroke={teaDef.stripeColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            )}
          </>
        )}

        {/* Ice cubes */}
        {ice && (
          <g fill="rgba(225, 247, 255, 0.85)" stroke="var(--cafe-ink)" strokeWidth="1.4">
            <rect x="22" y="29" width="8" height="8" rx="2" transform="rotate(-12 26 33)" />
            <rect x="33" y="33" width="8" height="8" rx="2" transform="rotate(14 37 37)" />
          </g>
        )}

        {/* Sinkers */}
        {sinkerDef && sinker !== 'cheese_foam' && (
          <g fill={sinkerDef.color} stroke="var(--cafe-ink)" strokeWidth="1.3">
            {sinker === 'pudding' ? (
              <path d="M21 51 Q32 45 43 51 L43 59 L21 59 Z" />
            ) : sinker === 'nata' ? (
              <>
                <rect x="22" y="50" width="6" height="6" rx="1" />
                <rect x="30" y="51" width="6" height="6" rx="1" />
                <rect x="36" y="48" width="6" height="6" rx="1" />
              </>
            ) : (
              <>
                <circle cx="24" cy="53" r="3.4" />
                <circle cx="32" cy="55" r="3.4" />
                <circle cx="39" cy="52" r="3.4" />
                <circle cx="28" cy="48" r="3" />
                <circle cx="36" cy="47" r="3" />
              </>
            )}
          </g>
        )}

        {/* Cheese foam top layer */}
        {sinker === 'cheese_foam' && (
          <path
            d="M15 20 L49 20 L49 28 Q42 32 36 27 Q30 32 24 27 Q18 31 15 27 Z"
            fill="#FFF7DF"
            stroke="var(--cafe-ink)"
            strokeWidth="1.5"
          />
        )}
      </g>

      {/* Cup outline overlay for crisp ink */}
      <path
        d="M16 20 L48 20 L43 58 Q32 61 21 58 Z"
        fill="none"
        stroke="var(--cafe-ink)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Rim / sealed film */}
      <ellipse
        cx="32"
        cy="20"
        rx="17"
        ry="4.8"
        fill={sealed ? (teaDef?.cupTop ?? '#F3E4C3') : '#FFFDF2'}
        stroke="var(--cafe-ink)"
        strokeWidth="2.6"
      />
    </svg>
  );
}

export function BuldakBowlSvg({
  sauce,
  topping = 'none',
  swirlProgress = 1,
  size = 44,
}: {
  sauce: SauceId | null;
  topping?: ToppingId;
  swirlProgress?: number;
  size?: number;
}) {
  const sauceDef = sauce ? getSauce(sauce) : null;
  const topDef = getTopping(topping);

  return (
    <svg width={size} height={size} viewBox="0 0 64 60" className="shrink-0 overflow-visible">
      {/* Nuclear flame indicator */}
      {sauce === 'nuclear' && (
        <path
          d="M32 3 Q39 11 35 17 Q39 16 39 11 Q44 17 38 22 L26 22 Q20 17 26 11 Q26 15 28 16 Q25 9 32 3 Z"
          fill="#EC4C3B"
          stroke="var(--cafe-ink)"
          strokeWidth="1.5"
        />
      )}

      {/* Ceramic terracotta bowl */}
      <path
        d="M9 28 A23 21 0 0 0 55 28 Z"
        fill="#E07A5F"
        stroke="var(--cafe-ink)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Cream ceramic rim */}
      <ellipse
        cx="32"
        cy="28"
        rx="24"
        ry="9.5"
        fill="#FFF7E8"
        stroke="var(--cafe-ink)"
        strokeWidth="2.8"
      />
      {/* Noodles / sauce base */}
      <ellipse
        cx="32"
        cy="28"
        rx="19.5"
        ry="7"
        fill={sauceDef ? sauceDef.color : '#F3CF86'}
      />
      {/* Noodle squiggle highlight */}
      <path
        d="M18 28 Q24 23 30 29 Q36 23 44 28"
        fill="none"
        stroke={sauceDef ? '#FCE8CA' : '#D9A75A'}
        strokeOpacity={sauceDef ? 0.45 + (1 - swirlProgress) * 0.4 : 0.7}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Topping */}
      {topping === 'cheese' && (
        <ellipse cx="30" cy="27" rx="8.5" ry="3.8" fill={topDef.color} stroke="var(--cafe-ink)" strokeWidth="1.2" />
      )}
      {topping === 'egg' && (
        <g>
          <ellipse cx="37" cy="27" rx="7.2" ry="4.5" fill="#FFFDF2" stroke="var(--cafe-ink)" strokeWidth="1.4" />
          <circle cx="37" cy="27" r="2.7" fill="#F59E0B" />
        </g>
      )}
      {topping === 'seaweed' && (
        <g>
          <rect x="24" y="24" width="14" height="5" rx="1.5" fill="#3E5A44" />
          <circle cx="29" cy="26.5" r="1" fill="#FFFDF2" />
          <circle cx="34" cy="26.5" r="1" fill="#FFFDF2" />
        </g>
      )}
    </svg>
  );
}

export function SnackSvg({ snack, size = 40 }: { snack: SnackId; size?: number }) {
  const def = getSnack(snack);
  return (
    <svg width={size} height={size} viewBox="0 0 56 54" className="shrink-0">
      <path
        d="M12 28 L44 28 L39 47 L17 47 Z"
        fill="#FFFDF2"
        stroke="var(--cafe-ink)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M15 35 L41 35" stroke="var(--cafe-primary)" strokeWidth="3.5" />
      {snack === 'classic_fries' || snack === 'fries' ? (
        <g>
          <g fill={def.color} stroke="var(--cafe-ink)" strokeWidth="2">
            <rect x="16" y="11" width="5.5" height="19" rx="1.5" transform="rotate(-10 18 20)" />
            <rect x="23" y="8" width="5.5" height="22" rx="1.5" />
            <rect x="30" y="10" width="5.5" height="20" rx="1.5" transform="rotate(8 32 20)" />
            <rect x="35" y="13" width="5.5" height="17" rx="1.5" transform="rotate(15 37 22)" />
          </g>
          {snack === 'fries' && (
            <path
              d="M15 16 Q21 12 25 18 Q29 11 34 17 Q38 14 41 18 Q39 24 34 22 Q28 26 23 22 Q18 25 15 16 Z"
              fill="#F59E0B"
              stroke="var(--cafe-ink)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          )}
        </g>
      ) : snack === 'takoyaki' ? (
        <g stroke="var(--cafe-ink)" strokeWidth="2">
          <circle cx="21" cy="24" r="7" fill={def.color} />
          <circle cx="35" cy="24" r="7" fill={def.color} />
          <circle cx="28" cy="16" r="7" fill={def.color} />
          <path d="M23 14 Q28 11 33 15" fill="none" stroke="#4B342B" strokeWidth="2" />
          <circle cx="28" cy="12" r="1.4" fill="#75BC88" stroke="none" />
        </g>
      ) : (
        <g fill={def.color} stroke="var(--cafe-ink)" strokeWidth="2">
          <circle cx="20" cy="25" r="6.8" />
          <circle cx="35" cy="24" r="7.2" />
          <circle cx="27" cy="16" r="7.2" />
          <circle cx="27" cy="26" r="5.5" />
        </g>
      )}
    </svg>
  );
}

export function RecipeIcon({ recipe, size = 38 }: { recipe: OrderRecipe; size?: number }) {
  if (recipe.kind === 'boba') {
    return <BobaCupSvg tea={recipe.tea} sinker={recipe.sinker} ice={recipe.ice} size={size} />;
  }
  if (recipe.kind === 'buldak') {
    return <BuldakBowlSvg sauce={recipe.sauce} topping={recipe.topping} size={size} />;
  }
  return <SnackSvg snack={recipe.snack} size={size} />;
}

export function formatRecipeLabel(recipe: OrderRecipe): string {
  if (recipe.kind === 'boba') {
    const t = getTea(recipe.tea).short;
    const s = getSinker(recipe.sinker).short;
    return `${t} · ${s}${recipe.ice ? ' · Iced' : ' · Hot'}`;
  }
  if (recipe.kind === 'buldak') {
    const sa = getSauce(recipe.sauce).short;
    const top = recipe.topping === 'none' ? '' : ` · ${getTopping(recipe.topping).short}`;
    return `${sa}${top}`;
  }
  return getSnack(recipe.snack).name;
}
