// Le clavier numerique mobile en locale FR insere une VIRGULE, pas un point.
// On remplace la virgule par un point, on garde uniquement les chiffres/points,
// et on s'assure qu'il n'y a qu'un seul point.
export function normaliserDecimal(value) {
  const avecPoint = value.replace(/,/g, '.');
  const nettoye = avecPoint.replace(/[^0-9.]/g, '');
  const premierPoint = nettoye.indexOf('.');
  if (premierPoint === -1) return nettoye;
  return nettoye.slice(0, premierPoint + 1) + nettoye.slice(premierPoint + 1).replace(/\./g, '');
}