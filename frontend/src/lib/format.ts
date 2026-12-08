const nf = new Intl.NumberFormat('fr-FR')
export const fcfa = (n: number) => `${nf.format(Math.round(n)).replace(/\u202f/g, '\u00a0')}\u00a0FCFA`
