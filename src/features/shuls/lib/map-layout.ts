export interface MapPoint {id:string;x:number;y:number}
export interface MapCluster {points:MapPoint[];x:number;y:number}
/** Group nearby marker anchors in screen pixels, independent of map provider. */
export function clusterMapPoints(points:MapPoint[],radius:number):MapCluster[] {
  const clusters:MapCluster[]=[];
  for(const p of points){
    const cluster=clusters.find(c=>Math.hypot(p.x-c.x,p.y-c.y)<radius);
    if(cluster){cluster.points.push(p);}
    else clusters.push({points:[p],x:p.x,y:p.y});
  }
  return clusters;
}
export function localMapZoom(distanceMiles:number):number {
  return distanceMiles<=0.5?16:distanceMiles<=1?15.5:15;
}
