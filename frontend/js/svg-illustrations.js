// مولد الرسومات المتجهة (SVG) المخصصة لكل قسم وكل صنف في منيو بيتزا جهاد
window.GehadSVG = (function () {
  const C = {
    gold: '#FDB813',
    red: '#E1251B',
    black: '#111111',
    cream: '#FFF9EC',
    crust: '#E89B3C',
    cheese: '#FFE066',
    green: '#2E7D32',
    brown: '#6D4C41',
    pink: '#D85A4A',
    choco: '#4E2A1E',
    caramel: '#C67D30',
    blue: '#29B6F6',
  };

  function wrapSvg(inner, viewBox = '0 0 120 90', className = 'item-svg') {
    return `<svg class="${className}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  }

  function easternPizzaSvg(variant) {
    let toppings = '';
    if (variant === 'cheese-mix') {
      toppings = `
        <path d="M40 34 Q60 26 80 36 Q86 52 72 62 Q52 68 38 56 Q32 44 40 34 Z" fill="${C.cheese}" stroke="${C.black}" stroke-width="2"/>
        <rect x="48" y="38" width="10" height="10" rx="2" fill="#FFFDF5" stroke="${C.black}" stroke-width="1.5"/>
        <rect x="64" y="45" width="11" height="9" rx="2" fill="${C.gold}" stroke="${C.black}" stroke-width="1.5"/>
        <circle cx="55" cy="55" r="4" fill="#FFF9EC" stroke="${C.black}" stroke-width="1.5"/>
      `;
    } else if (variant === 'mushroom') {
      toppings = `
        <path d="M42 40 C42 32 54 32 54 40 Z" fill="#D7CCC8" stroke="${C.black}" stroke-width="1.8"/>
        <rect x="46" y="40" width="4" height="5" fill="#BCAAA4" stroke="${C.black}" stroke-width="1.5"/>
        <path d="M66 36 C66 28 78 28 78 36 Z" fill="#D7CCC8" stroke="${C.black}" stroke-width="1.8"/>
        <rect x="70" y="36" width="4" height="5" fill="#BCAAA4" stroke="${C.black}" stroke-width="1.5"/>
        <circle cx="58" cy="54" r="3.5" fill="${C.green}" stroke="${C.black}" stroke-width="1.5"/>
        <circle cx="72" cy="53" r="3.5" fill="${C.black}"/>
      `;
    } else if (variant === 'sausage' || variant === 'meat-mix') {
      toppings = `
        <ellipse cx="48" cy="40" rx="7" ry="4" transform="rotate(-20 48 40)" fill="${C.brown}" stroke="${C.black}" stroke-width="1.8"/>
        <ellipse cx="70" cy="42" rx="7" ry="4" transform="rotate(25 70 42)" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <ellipse cx="58" cy="55" rx="7" ry="4" transform="rotate(10 58 55)" fill="${C.brown}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="44" cy="53" r="3" fill="${C.green}" stroke="${C.black}" stroke-width="1.5"/>
        <circle cx="74" cy="55" r="3" fill="${C.red}" stroke="${C.black}" stroke-width="1.5"/>
      `;
    } else if (variant === 'pastrami') {
      toppings = `
        <path d="M42 38 L54 34 L52 46 Z" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <path d="M64 36 L78 40 L70 49 Z" fill="${C.pink}" stroke="${C.black}" stroke-width="1.8"/>
        <path d="M50 52 L64 50 L58 60 Z" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="60" cy="42" r="3" fill="${C.green}" stroke="${C.black}" stroke-width="1.4"/>
      `;
    } else if (variant === 'chicken-ranch') {
      toppings = `
        <rect x="42" y="36" width="11" height="8" rx="3" fill="#F4C27A" stroke="${C.black}" stroke-width="1.8"/>
        <rect x="65" y="42" width="11" height="8" rx="3" fill="#F4C27A" stroke="${C.black}" stroke-width="1.8"/>
        <rect x="50" y="51" width="11" height="8" rx="3" fill="#F4C27A" stroke="${C.black}" stroke-width="1.8"/>
        <path d="M36 46 Q50 38 62 46 T84 44" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      `;
    } else {
      // seafood
      toppings = `
        <path d="M44 44 C40 36 52 32 54 40 C54 44 48 46 44 44 Z" fill="#FF8A65" stroke="${C.black}" stroke-width="1.8"/>
        <path d="M68 48 C64 40 76 36 78 44 C78 48 72 50 68 48 Z" fill="#FF8A65" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="58" cy="54" r="5" fill="#FFF" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="58" cy="54" r="2" fill="${C.gold}"/>
      `;
    }

    return wrapSvg(`
      <ellipse cx="60" cy="76" rx="44" ry="8" fill="rgba(17,17,17,0.1)"/>
      <rect x="24" y="20" width="72" height="52" rx="14" fill="${C.crust}" stroke="${C.black}" stroke-width="3"/>
      <rect x="30" y="25" width="60" height="42" rx="10" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
      <line x1="60" y1="25" x2="60" y2="67" stroke="${C.black}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.45"/>
      <line x1="30" y1="46" x2="90" y2="46" stroke="${C.black}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.45"/>
      ${toppings}
    `);
  }

  function italianPizzaSvg(variant) {
    let toppings = '';
    if (variant === 'pepperoni') {
      toppings = `
        <circle cx="48" cy="36" r="6" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="70" cy="38" r="6" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="58" cy="52" r="6" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="44" cy="54" r="5" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
        <circle cx="74" cy="54" r="5" fill="${C.red}" stroke="${C.black}" stroke-width="1.8"/>
      `;
    } else if (variant === 'fourseason') {
      toppings = `
        <path d="M60 45 L60 19 A26 26 0 0 1 86 45 Z" fill="${C.red}" opacity="0.85"/>
        <path d="M60 45 L86 45 A26 26 0 0 1 60 71 Z" fill="${C.gold}"/>
        <path d="M60 45 L60 71 A26 26 0 0 1 34 45 Z" fill="${C.crust}"/>
        <path d="M60 45 L34 45 A26 26 0 0 1 60 19 Z" fill="${C.cheese}"/>
        <line x1="60" y1="19" x2="60" y2="71" stroke="${C.black}" stroke-width="2"/>
        <line x1="34" y1="45" x2="86" y2="45" stroke="${C.black}" stroke-width="2"/>
      `;
    } else if (variant === 'bbq') {
      toppings = `
        <rect x="44" y="34" width="10" height="7" rx="2" fill="${C.brown}" stroke="${C.black}" stroke-width="1.6"/>
        <rect x="66" y="36" width="10" height="7" rx="2" fill="${C.brown}" stroke="${C.black}" stroke-width="1.6"/>
        <path d="M40 50 Q60 42 80 52" fill="none" stroke="${C.brown}" stroke-width="3.2" stroke-linecap="round"/>
      `;
    } else if (variant === 'shrimp') {
      toppings = `
        <path d="M44 40 C42 32 54 32 54 39 Z" fill="#FF7043" stroke="${C.black}" stroke-width="1.6"/>
        <path d="M66 42 C64 34 76 34 76 41 Z" fill="#FF7043" stroke="${C.black}" stroke-width="1.6"/>
        <circle cx="58" cy="54" r="4" fill="${C.green}" stroke="${C.black}" stroke-width="1.5"/>
      `;
    } else {
      toppings = `
        <rect x="44" y="34" width="12" height="7" rx="2" fill="${C.pink}" stroke="${C.black}" stroke-width="1.6"/>
        <ellipse cx="70" cy="40" rx="6" ry="4" fill="${C.brown}" stroke="${C.black}" stroke-width="1.6"/>
        <circle cx="56" cy="54" r="5" fill="${C.red}" stroke="${C.black}" stroke-width="1.6"/>
      `;
    }

    return wrapSvg(`
      <ellipse cx="60" cy="77" rx="36" ry="7" fill="rgba(17,17,17,0.1)"/>
      <circle cx="60" cy="45" r="32" fill="${C.crust}" stroke="${C.black}" stroke-width="3"/>
      <circle cx="60" cy="45" r="26" fill="${C.cheese}" stroke="${C.red}" stroke-width="2.5"/>
      ${toppings}
    `);
  }

  function rollSvg(variant) {
    const accent =
      variant === 'crunchy' ? C.gold : variant === 'seafood' ? '#FF7043' : C.red;
    return wrapSvg(`
      <ellipse cx="60" cy="74" rx="44" ry="7" fill="rgba(17,17,17,0.1)"/>
      <g transform="rotate(-10 60 45)">
        <rect x="20" y="28" width="80" height="32" rx="16" fill="${C.crust}" stroke="${C.black}" stroke-width="3"/>
        <path d="M35 28 L42 60 M55 28 L62 60 M75 28 L82 60" stroke="${C.black}" stroke-width="2" opacity="0.5"/>
        <circle cx="24" cy="44" r="10" fill="${accent}" stroke="${C.black}" stroke-width="2.5"/>
        <circle cx="24" cy="44" r="4" fill="${C.cheese}"/>
        <circle cx="96" cy="44" r="10" fill="${C.cheese}" stroke="${C.black}" stroke-width="2.5"/>
      </g>
    `);
  }

  function crepeSvg(variant) {
    const filling = variant === 'zinger' ? C.gold : variant === 'shawerma' ? C.brown : C.red;
    return wrapSvg(`
      <ellipse cx="60" cy="78" rx="34" ry="6" fill="rgba(17,17,17,0.1)"/>
      <path d="M32 28 L88 28 L60 76 Z" fill="${C.gold}" stroke="${C.black}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M32 28 Q60 16 88 28 Q74 38 60 32 Q46 38 32 28 Z" fill="${filling}" stroke="${C.black}" stroke-width="2.5"/>
      <circle cx="52" cy="24" r="4" fill="${C.green}" stroke="${C.black}" stroke-width="1.5"/>
      <circle cx="68" cy="24" r="4" fill="${C.cheese}" stroke="${C.black}" stroke-width="1.5"/>
      <path d="M44 48 L76 48" stroke="${C.red}" stroke-width="4" stroke-linecap="round"/>
    `);
  }

  function hawawshiSvg(variant) {
    const meat = variant === 'pastrami' ? C.red : C.brown;
    return wrapSvg(`
      <ellipse cx="60" cy="75" rx="40" ry="7" fill="rgba(17,17,17,0.1)"/>
      <path d="M24 52 C24 26 96 26 96 52 Z" fill="${C.crust}" stroke="${C.black}" stroke-width="3"/>
      <path d="M24 52 L96 52 L90 64 L30 64 Z" fill="${meat}" stroke="${C.black}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M36 52 Q48 60 60 52 Q72 60 84 52" fill="${C.cheese}" stroke="${C.black}" stroke-width="1.8"/>
      <circle cx="48" cy="36" r="2" fill="${C.cream}"/>
      <circle cx="60" cy="33" r="2" fill="${C.cream}"/>
      <circle cx="72" cy="36" r="2" fill="${C.cream}"/>
    `);
  }

  function sweetSvg(variant) {
    if (variant === 'crepe') {
      return wrapSvg(`
        <ellipse cx="60" cy="77" rx="34" ry="6" fill="rgba(17,17,17,0.1)"/>
        <path d="M32 28 L88 28 L60 75 Z" fill="${C.crust}" stroke="${C.black}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M32 28 Q60 16 88 28 Z" fill="${C.choco}" stroke="${C.black}" stroke-width="2.5"/>
        <circle cx="52" cy="24" r="5" fill="${C.cheese}" stroke="${C.black}" stroke-width="1.5"/>
        <circle cx="68" cy="24" r="5" fill="${C.cheese}" stroke="${C.black}" stroke-width="1.5"/>
      `);
    }
    const topColor = variant === 'nutella' ? C.choco : variant === 'lotus' ? C.caramel : '#FFFDF5';
    return wrapSvg(`
      <ellipse cx="60" cy="76" rx="42" ry="7" fill="rgba(17,17,17,0.1)"/>
      <rect x="26" y="24" width="68" height="46" rx="14" fill="${C.crust}" stroke="${C.black}" stroke-width="3"/>
      <rect x="33" y="30" width="54" height="34" rx="10" fill="${topColor}" stroke="${C.black}" stroke-width="2"/>
      <path d="M38 42 Q60 32 82 42" fill="none" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="52" r="5" fill="${C.red}" stroke="${C.black}" stroke-width="1.5"/>
    `);
  }

  function sidesSvg(variant) {
    if (variant === 'garlic') {
      return wrapSvg(`
        <ellipse cx="60" cy="75" rx="38" ry="6" fill="rgba(17,17,17,0.1)"/>
        <ellipse cx="48" cy="48" rx="18" ry="11" transform="rotate(-15 48 48)" fill="${C.crust}" stroke="${C.black}" stroke-width="2.5"/>
        <ellipse cx="72" cy="52" rx="18" ry="11" transform="rotate(15 72 52)" fill="${C.gold}" stroke="${C.black}" stroke-width="2.5"/>
        <circle cx="48" cy="48" r="3" fill="${C.green}"/>
        <circle cx="72" cy="52" r="3" fill="${C.green}"/>
      `);
    }
    return wrapSvg(`
      <ellipse cx="60" cy="78" rx="32" ry="6" fill="rgba(17,17,17,0.1)"/>
      <rect x="38" y="20" width="8" height="28" rx="3" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
      <rect x="50" y="16" width="8" height="32" rx="3" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
      <rect x="62" y="18" width="8" height="30" rx="3" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
      <rect x="74" y="22" width="8" height="26" rx="3" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
      <path d="M34 40 L86 40 L78 72 L42 72 Z" fill="${C.red}" stroke="${C.black}" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="60" cy="56" r="8" fill="${C.cheese}" stroke="${C.black}" stroke-width="2"/>
    `);
  }

  function drinksSvg(variant) {
    if (variant === 'water') {
      return wrapSvg(`
        <ellipse cx="60" cy="79" rx="20" ry="5" fill="rgba(17,17,17,0.1)"/>
        <rect x="52" y="14" width="16" height="8" rx="2" fill="${C.blue}" stroke="${C.black}" stroke-width="2"/>
        <rect x="44" y="22" width="32" height="52" rx="8" fill="#E1F5FE" stroke="${C.black}" stroke-width="3"/>
        <rect x="44" y="38" width="32" height="16" fill="${C.blue}" stroke="${C.black}" stroke-width="2"/>
      `);
    }
    return wrapSvg(`
      <ellipse cx="60" cy="79" rx="22" ry="5" fill="rgba(17,17,17,0.1)"/>
      <rect x="42" y="20" width="36" height="54" rx="8" fill="${C.red}" stroke="${C.black}" stroke-width="3"/>
      <rect x="44" y="16" width="32" height="6" rx="3" fill="#E0E0E0" stroke="${C.black}" stroke-width="2"/>
      <path d="M42 42 Q60 34 78 42 L78 54 Q60 46 42 54 Z" fill="${C.gold}" stroke="${C.black}" stroke-width="2"/>
    `);
  }

  function getIllustration(svgKey) {
    if (!svgKey) return easternPizzaSvg('cheese-mix');

    if (svgKey.startsWith('cat-')) {
      const map = {
        'cat-eastern-pizza': () => easternPizzaSvg('cheese-mix'),
        'cat-italian-pizza': () => italianPizzaSvg('pepperoni'),
        'cat-stuffed-roll': () => rollSvg('meat'),
        'cat-savory-crepe': () => crepeSvg('zinger'),
        'cat-hawawshi': () => hawawshiSvg('meat'),
        'cat-sweet-feteer': () => sweetSvg('nutella'),
        'cat-sides': () => sidesSvg('fries'),
        'cat-drinks': () => drinksSvg('can'),
      };
      return (map[svgKey] || map['cat-eastern-pizza'])();
    }

    if (svgKey.startsWith('pizza-')) return easternPizzaSvg(svgKey.replace('pizza-', ''));
    if (svgKey.startsWith('italian-')) return italianPizzaSvg(svgKey.replace('italian-', ''));
    if (svgKey.startsWith('roll-')) return rollSvg(svgKey.replace('roll-', ''));
    if (svgKey.startsWith('crepe-')) return crepeSvg(svgKey.replace('crepe-', ''));
    if (svgKey.startsWith('hawawshi-')) return hawawshiSvg(svgKey.replace('hawawshi-', ''));
    if (svgKey.startsWith('sweet-')) return sweetSvg(svgKey.replace('sweet-', ''));
    if (svgKey.startsWith('side-')) return sidesSvg(svgKey.includes('garlic') ? 'garlic' : 'fries');
    if (svgKey.startsWith('drink-')) return drinksSvg(svgKey.includes('water') ? 'water' : 'can');

    return easternPizzaSvg('cheese-mix');
  }

  return { getIllustration };
})();
