// Fichier généré par tools/px/village_nav.py : ne pas modifier à la main.
// Réseau de passages des promeneurs (repère de l’image 216 x 306, à multiplier par 4 dans la carte).
// nodes = points, edges = liaisons, doors = seuil de chaque lieu, plaza = anneau autour de la fontaine,
// pines = sapins (calque pine_<mode>.png, pied du tronc), trees = arbres ronds (pied du tronc, feuillage « canopy »).
export const VILLAGE_NAV = {
  nodes: [[139,157],[136,168],[127,177],[115,181],[101,181],[89,177],[80,168],[77,157],[80,146],[89,137],[101,133],[115,133],[127,137],[136,146],[108,120],[108,74],[84,140],[60,118],[40,104],[138,146],[155,138],[162,122],[180,101],[80,160],[86,172],[86,189],[62,189],[139,160],[150,176],[150,195],[180,195],[86,184],[70,210],[75,221],[136,170],[149,180],[149,196],[160,198],[154,214],[146,226],[146,270],[179,270]] as [number,number][],
  edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,0],[10,14],[14,15],[9,16],[16,17],[17,18],[13,19],[19,20],[20,21],[21,22],[7,23],[23,24],[24,25],[25,26],[0,27],[27,28],[28,29],[29,30],[5,31],[31,32],[32,33],[1,34],[34,35],[35,36],[36,37],[37,38],[38,39],[39,40],[40,41]] as [number,number][],
  doors: {mairie: 15, casino: 18, taverne: 22, poste_garde: 26, planque: 30, cimetiere: 33, maison: 41} as Record<string, number>,
  plaza: [0,1,2,3,4,5,6,7,8,9,10,11,12,13],
  pines: [[4,112],[4,300],[54,296],[212,216],[148,130],[60,30]] as [number,number][],
  trees: [[84,112],[134,110],[206,128],[122,206],[110,290],[206,300],[12,30],[58,124],[150,202],[196,202]] as [number,number][],
}
