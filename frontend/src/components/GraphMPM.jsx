import { useMemo, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  MarkerType,
  MiniMap,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
} from 'react-flow-renderer';
import 'react-flow-renderer/dist/style.css';

// Composant de nœud MPM
const MPMNode = ({ data }) => {
  const { nom, duree, tot, tard, fin_tot, fin_tard, marge, est_critique, estSpeciale } = data;
  
  // Style spécial pour Début et Fin (toujours critiques)
  if (estSpeciale) {
    return (
      <div className="relative" style={{ width: 100, height: 100 }}>
        <Handle type="target" position={Position.Top} id="top" style={{ background: '#ef4444', width: 8, height: 8 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: '#ef4444', width: 8, height: 8 }} />
        
        <div className="w-24 h-24 rounded-full shadow-lg flex flex-col items-center justify-center border-2 bg-gradient-to-r from-red-500 to-red-600 border-red-700 text-white">
          <div className="font-bold text-lg">{nom}</div>
          <div className="text-xs opacity-80">Durée: {duree}</div>
        </div>
        
        {tot !== undefined && tot !== null && (
          <>
            <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border bg-red-200 border-red-500 text-red-700">
              {tot}
            </div>
            <div className="absolute -top-4 -right-4 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border bg-red-200 border-red-500 text-red-700">
              {tard}
            </div>
            <div className="absolute -bottom-4 -left-4 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border bg-red-200 border-red-500 text-red-700">
              {fin_tot}
            </div>
            <div className="absolute -bottom-4 -right-4 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border bg-red-200 border-red-500 text-red-700">
              {fin_tard}
            </div>
          </>
        )}
        
        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-400 text-red-700 whitespace-nowrap">
          🔥 CRITIQUE
        </div>
      </div>
    );
  }
  
  return (
    <div className="relative" style={{ width: 140, height: 140 }}>
      <Handle type="target" position={Position.Top} id="top" style={{ background: '#333', width: 8, height: 8 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: '#333', width: 8, height: 8 }} />
      
      <div 
        className={`w-36 h-36 rounded-full border-2 shadow-md flex flex-col items-center justify-center
          ${est_critique 
            ? 'bg-red-50 border-red-500' 
            : 'bg-blue-50 border-blue-500'}`}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
      >
        <div className={`font-bold text-xl ${est_critique ? 'text-red-700' : 'text-blue-700'}`}>
          {nom}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">Durée: {duree}</div>
      </div>
      
      {/* Quadrants */}
      <div className="absolute -top-5 -left-5 w-12 h-12 bg-green-100 rounded-full flex flex-col items-center justify-center border border-green-400">
        <div className="text-[8px] text-green-700 font-bold">TÔT</div>
        <div className="text-sm font-bold text-green-800">{tot}</div>
      </div>
      <div className="absolute -top-5 -right-5 w-12 h-12 bg-orange-100 rounded-full flex flex-col items-center justify-center border border-orange-400">
        <div className="text-[8px] text-orange-700 font-bold">TARD</div>
        <div className="text-sm font-bold text-orange-800">{tard}</div>
      </div>
      <div className="absolute -bottom-5 -left-5 w-12 h-12 bg-green-100 rounded-full flex flex-col items-center justify-center border border-green-400">
        <div className="text-[8px] text-green-700 font-bold">FIN</div>
        <div className="text-sm font-bold text-green-800">{fin_tot}</div>
      </div>
      <div className="absolute -bottom-5 -right-5 w-12 h-12 bg-orange-100 rounded-full flex flex-col items-center justify-center border border-orange-400">
        <div className="text-[8px] text-orange-700 font-bold">FIN</div>
        <div className="text-sm font-bold text-orange-800">{fin_tard}</div>
      </div>
      
      {/* Marge */}
      <div className={`absolute -top-8 left-1/2 transform -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap z-10
        ${marge === 0 ? 'bg-red-500 text-white' : 'bg-gray-500 text-white'}`}>
        Marge = {marge}
      </div>
      
      {est_critique && (
        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-yellow-400 text-red-700 whitespace-nowrap">
          ⚠️ CRITIQUE
        </div>
      )}
    </div>
  );
};

const GraphMPM = ({ schedule }) => {
  const { initialNodes, initialEdges } = useMemo(() => {
    if (!schedule?.taches?.length) {
      return { initialNodes: [], initialEdges: [] };
    }
    
    const tasks = schedule.taches;
    const dependances = schedule.dependances || [];
    
    // Récupérer les valeurs du backend
    const cheminCritiqueComplet = schedule.resultats?.chemin_critique || [];
    const dureeTotale = schedule.resultats?.duree_totale || 0;
    
    console.log("=== DONNÉES REÇUES DU BACKEND ===");
    console.log("Chemin critique complet:", cheminCritiqueComplet);
    
    // Trouver les tâches sans prédécesseur et sans successeur
    const allTaskNames = tasks.map(t => t.nom);
    const hasPredecessor = new Set();
    const hasSuccessor = new Set();
    
    dependances.forEach(dep => {
      hasPredecessor.add(dep.tache_cible_nom);
      hasSuccessor.add(dep.tache_source_nom);
    });
    
    const tachesSansPred = allTaskNames.filter(t => !hasPredecessor.has(t));
    const tachesSansSucc = allTaskNames.filter(t => !hasSuccessor.has(t));
    
    // Créer les nœuds des tâches normales
    const nodes = tasks.map((task, index) => {
      const cols = Math.min(4, Math.ceil(Math.sqrt(tasks.length + 2)));
      let row = Math.floor(index / cols) + 1;
      let col = index % cols;
      
      const tot = task.date_debut_plus_tot ?? 0;
      const fin_tot = task.date_fin_plus_tot ?? task.duree;
      const tard = task.date_debut_plus_tard ?? 0;
      const fin_tard = task.date_fin_plus_tard ?? task.duree;
      const marge = task.marge ?? (tard - tot);
      const estCritique = schedule.resultats?.chemin_critique_taches?.includes(task.nom) || false;
      
      return {
        id: task.nom,
        type: 'mpmNode',
        data: {
          nom: task.nom,
          duree: task.duree,
          tot: tot,
          tard: tard,
          fin_tot: fin_tot,
          fin_tard: fin_tard,
          marge: marge,
          est_critique: estCritique,
          estSpeciale: false,
        },
        position: { x: col * 280 + 80, y: row * 250 + 80 },
      };
    });
    
    // Ajouter le nœud Début (toujours critique)
    const debutNode = {
      id: 'Déb',
      type: 'mpmNode',
      data: {
        nom: 'Déb',
        duree: 0,
        tot: 0,
        tard: 0,
        fin_tot: 0,
        fin_tard: 0,
        marge: 0,
        est_critique: true,
        estSpeciale: true,
      },
      position: { x: 300, y: 30 },
    };
    
    // Ajouter le nœud Fin (toujours critique)
    const maxRow = Math.max(...nodes.map(n => n.position.y), 0);
    const finNode = {
      id: 'Fin',
      type: 'mpmNode',
      data: {
        nom: 'Fin',
        duree: 0,
        tot: dureeTotale,
        tard: dureeTotale,
        fin_tot: dureeTotale,
        fin_tard: dureeTotale,
        marge: 0,
        est_critique: true,
        estSpeciale: true,
      },
      position: { x: 300, y: maxRow + 200 },
    };
    
    nodes.push(debutNode, finNode);
    
    // Création des flèches
    const edges = [];
    
    dependances.forEach((dep, idx) => {
      const source = dep.tache_source_nom;
      const target = dep.tache_cible_nom;
      const isCritical = schedule.resultats?.chemin_critique_taches?.includes(source) && 
                        schedule.resultats?.chemin_critique_taches?.includes(target);
      
      edges.push({
        id: `e-${idx}`,
        source: source,
        target: target,
        sourceHandle: 'bottom',
        targetHandle: 'top',
        label: 'FD',
        labelStyle: { 
          fill: isCritical ? '#ef4444' : '#64748b', 
          fontWeight: 'bold',
          fontSize: 10,
        },
        labelBgStyle: { fill: 'white', fillOpacity: 0.9, rx: 3, ry: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isCritical ? '#ef4444' : '#64748b',
          width: 16,
          height: 16,
        },
        style: {
          stroke: isCritical ? '#ef4444' : '#64748b',
          strokeWidth: isCritical ? 3 : 2,
        },
        animated: isCritical,
        type: 'smoothstep',
      });
    });
    
    // Flèches Début → tâches sans prédécesseur (toujours critiques car Déb est critique)
    tachesSansPred.forEach((taskNom) => {
      edges.push({
        id: `e-deb-${taskNom}`,
        source: 'Déb',
        target: taskNom,
        sourceHandle: 'bottom',
        targetHandle: 'top',
        label: 'FD',
        labelStyle: { fill: '#ef4444', fontWeight: 'bold', fontSize: 10 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.9 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444', width: 16, height: 16 },
        style: { stroke: '#ef4444', strokeWidth: 3 },
        animated: true,
        type: 'smoothstep',
      });
    });
    
    // Flèches tâches sans successeur → Fin (toujours critiques car Fin est critique)
    tachesSansSucc.forEach((taskNom) => {
      const isCritical = schedule.resultats?.chemin_critique_taches?.includes(taskNom);
      edges.push({
        id: `e-${taskNom}-fin`,
        source: taskNom,
        target: 'Fin',
        sourceHandle: 'bottom',
        targetHandle: 'top',
        label: 'FD',
        labelStyle: { fill: isCritical ? '#ef4444' : '#64748b', fontWeight: 'bold', fontSize: 10 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.9 },
        markerEnd: { type: MarkerType.ArrowClosed, color: isCritical ? '#ef4444' : '#64748b', width: 16, height: 16 },
        style: { stroke: isCritical ? '#ef4444' : '#64748b', strokeWidth: isCritical ? 3 : 2 },
        animated: isCritical,
        type: 'smoothstep',
      });
    });
    
    return { initialNodes: nodes, initialEdges: edges };
  }, [schedule]);
  
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges]);
  
  const nodeTypes = useMemo(() => ({ mpmNode: MPMNode }), []);
  
  if (!schedule?.taches?.length) {
    return (
      <div className="bg-gray-50 rounded-xl p-12 text-center border-2 border-gray-200">
        <div className="text-6xl mb-4">📊</div>
        <p className="text-gray-500">Calculez l'ordonnancement d'abord</p>
      </div>
    );
  }
  
  const cheminCritiqueComplet = schedule.resultats?.chemin_critique || [];
  const stats = {
    total: schedule.taches.length,
    dependances: schedule.dependances?.length || 0,
    duree: schedule.resultats?.duree_totale || 0,
  };
  
  return (
    <div className="space-y-4">
      {/* Statistiques */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="text-sm text-gray-500">
            📊 {stats.total} tâches | 🔗 {stats.dependances} dépendances
          </div>
          <div className="text-sm font-bold text-blue-600">
            ⏱️ Durée totale: {stats.duree} jours
          </div>
        </div>
      </div>
      
      {/* Le graphe */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200" style={{ height: '650px' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.3}
          maxZoom={1.5}
        >
          <Controls />
          <MiniMap />
          <Background variant="dots" gap={20} size={1} color="#e2e8f0" />
        </ReactFlow>
      </div>
      
      {/* Légende */}
      <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
        <div className="flex justify-center gap-6 text-xs text-gray-500 flex-wrap">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>Tâche normale</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>Tâche critique</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-red-600"></div>
            <span>Début / Fin (critiques)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-6 h-0.5 bg-red-500"></div>
            <span>Chemin critique</span>
          </div>
        </div>
      </div>
      
      {/* CHEMIN CRITIQUE COMPLET AVEC DÉB ET FIN */}
      {cheminCritiqueComplet.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-4 border-2 border-red-300 shadow-md">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
              <span className="font-bold text-red-700 text-sm uppercase tracking-wide">🔥 CHEMIN CRITIQUE COMPLET</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {cheminCritiqueComplet.map((task, idx) => (
                <span key={idx} className="flex items-center gap-2">
                  <span className={`font-mono font-bold px-3 py-1 rounded-full text-sm shadow-sm
                    ${task === 'Déb' || task === 'Fin' 
                      ? 'bg-red-600 text-white' 
                      : 'bg-red-100 text-red-700 border border-red-300'}`}>
                    {task}
                  </span>
                  {idx < cheminCritiqueComplet.length - 1 && (
                    <span className="text-red-500 text-xl font-bold animate-pulse">→</span>
                  )}
                </span>
              ))}
            </div>
            <div className="text-red-600 text-xs font-bold bg-red-100 px-3 py-1 rounded-full">
              📅 Durée totale: {stats.duree} jours
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GraphMPM;