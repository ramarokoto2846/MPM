import { useMemo, useCallback, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  MarkerType,
  MiniMap,
  useNodesState,
  useEdgesState,
} from 'react-flow-renderer';
import 'react-flow-renderer/dist/style.css';

// Composant de nœud MPM avec cercle divisé en 4 quadrants
const MPMNode = ({ data }) => {
  const { nom, duree, debut_tot, fin_tot, debut_tard, fin_tard, marge, est_critique } = data;
  
  return (
    <div className="relative" style={{ width: 120, height: 120 }}>
      {/* Cercle principal */}
      <div 
        className={`w-28 h-28 rounded-full border-4 shadow-lg flex flex-col items-center justify-center
          ${est_critique 
            ? 'bg-red-100 border-red-500' 
            : 'bg-blue-100 border-blue-500'}`}
        style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
      >
        {/* Nom de la tâche au centre */}
        <div className="text-center">
          <div className={`font-bold text-xl ${est_critique ? 'text-red-700' : 'text-blue-700'}`}>
            {nom}
          </div>
          <div className="text-xs text-gray-500">Durée: {duree}j</div>
        </div>
      </div>
      
      {/* Quadrant supérieur gauche - Date au plus tôt (début) */}
      <div className="absolute -top-5 -left-5 w-10 h-10 bg-green-100 rounded-full flex flex-col items-center justify-center border-2 border-green-500 shadow-md">
        <div className="text-[8px] text-green-600 font-bold">TÔT</div>
        <div className="text-xs font-bold text-green-700">{debut_tot}</div>
      </div>
      
      {/* Quadrant supérieur droit - Date au plus tard (début) */}
      <div className="absolute -top-5 -right-5 w-10 h-10 bg-orange-100 rounded-full flex flex-col items-center justify-center border-2 border-orange-500 shadow-md">
        <div className="text-[8px] text-orange-600 font-bold">TARD</div>
        <div className="text-xs font-bold text-orange-700">{debut_tard}</div>
      </div>
      
      {/* Quadrant inférieur gauche - Fin au plus tôt */}
      <div className="absolute -bottom-5 -left-5 w-10 h-10 bg-green-100 rounded-full flex flex-col items-center justify-center border-2 border-green-500 shadow-md">
        <div className="text-[8px] text-green-600 font-bold">FIN</div>
        <div className="text-xs font-bold text-green-700">{fin_tot}</div>
      </div>
      
      {/* Quadrant inférieur droit - Fin au plus tard */}
      <div className="absolute -bottom-5 -right-5 w-10 h-10 bg-orange-100 rounded-full flex flex-col items-center justify-center border-2 border-orange-500 shadow-md">
        <div className="text-[8px] text-orange-600 font-bold">FIN</div>
        <div className="text-xs font-bold text-orange-700">{fin_tard}</div>
      </div>
      
      {/* Indicateur de marge en haut */}
      {marge !== undefined && marge !== null && (
        <div className={`absolute -top-8 left-1/2 transform -translate-x-1/2 px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap
          ${marge === 0 
            ? 'bg-red-500 text-white' 
            : 'bg-gray-400 text-white'}`}
        >
          Marge: {marge}j
        </div>
      )}
      
      {/* Indicateur de chemin critique */}
      {est_critique && (
        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-400 text-red-600 whitespace-nowrap animate-pulse">
          ⚠️ CRITIQUE
        </div>
      )}
    </div>
  );
};

const GraphMPM = ({ schedule }) => {
  const { initialNodes, initialEdges } = useMemo(() => {
    if (!schedule || !schedule.taches || schedule.taches.length === 0) {
      return { initialNodes: [], initialEdges: [] };
    }
    
    const tasks = schedule.taches;
    const critical = schedule.resultats?.chemin_critique || [];
    const dependances = schedule.dependances || [];
    
    console.log('📊 Tâches:', tasks.length);
    console.log('🔗 Dépendances:', dependances.length);
    
    // Positionnement automatique en grille
    const nodes = tasks.map((task, index) => {
      const cols = Math.ceil(Math.sqrt(tasks.length));
      const row = Math.floor(index / cols);
      const col = index % cols;
      
      const debutTot = task.date_debut_plus_tot ?? 0;
      const finTot = task.date_fin_plus_tot ?? task.duree;
      const debutTard = task.date_debut_plus_tard ?? 0;
      const finTard = task.date_fin_plus_tard ?? task.duree;
      const marge = task.marge ?? 0;
      const estCritique = critical.includes(task.nom);
      
      return {
        id: task.nom,
        type: 'mpmNode',
        data: {
          nom: task.nom,
          duree: task.duree,
          debut_tot: debutTot,
          fin_tot: finTot,
          debut_tard: debutTard,
          fin_tard: finTard,
          marge: marge,
          est_critique: estCritique,
        },
        position: { 
          x: col * 200 + 100, 
          y: row * 200 + 100 
        },
      };
    });
    
    // Créer les arêtes (dépendances)
    const edges = dependances.map((dep, idx) => {
      const isCritical = critical.includes(dep.tache_source_nom) && 
                        critical.includes(dep.tache_cible_nom);
      
      // Type de lien
      let linkLabel = '';
      switch (dep.type_lien) {
        case 'fin_debut': linkLabel = 'FD'; break;
        case 'debut_debut': linkLabel = 'DD'; break;
        case 'fin_fin': linkLabel = 'FF'; break;
        case 'debut_fin': linkLabel = 'DF'; break;
        default: linkLabel = '';
      }
      if (dep.decalage > 0) linkLabel += `+${dep.decalage}`;
      
      return {
        id: `edge-${idx}`,
        source: dep.tache_source_nom,
        target: dep.tache_cible_nom,
        label: linkLabel,
        labelStyle: { 
          fill: isCritical ? '#ef4444' : '#64748b', 
          fontWeight: 'bold',
          fontSize: 10,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isCritical ? '#ef4444' : '#64748b',
        },
        style: {
          stroke: isCritical ? '#ef4444' : '#64748b',
          strokeWidth: isCritical ? 3 : 2,
        },
        animated: isCritical,
        type: 'smoothstep',
      };
    });
    
    return { initialNodes: nodes, initialEdges: edges };
  }, [schedule]);
  
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges]);
  
  // Types de nœuds personnalisés
  const nodeTypes = useMemo(() => ({
    mpmNode: MPMNode,
  }), []);
  
  if (!schedule || !schedule.taches || schedule.taches.length === 0) {
    return (
      <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-12 text-center">
        <div className="text-7xl mb-4">📊</div>
        <h3 className="text-xl font-bold text-yellow-800 mb-2">Aucune tâche à afficher</h3>
        <p className="text-yellow-700">
          Ajoutez des tâches et des dépendances, puis cliquez sur "Calculer MPM".
        </p>
      </div>
    );
  }
  
  const stats = {
    total: schedule.taches.length,
    dependances: schedule.dependances?.length || 0,
    critiques: schedule.taches.filter(t => schedule.resultats?.chemin_critique?.includes(t.nom)).length,
    duree: schedule.resultats?.duree_totale || 0,
  };
  
  return (
    <div className="space-y-4">
      {/* Panneau de statistiques */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-3 text-center text-white shadow-lg">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-xs">Tâches</div>
        </div>
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-3 text-center text-white shadow-lg">
          <div className="text-2xl font-bold">{stats.dependances}</div>
          <div className="text-xs">Dépendances</div>
        </div>
        <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-xl p-3 text-center text-white shadow-lg">
          <div className="text-2xl font-bold">{stats.critiques}</div>
          <div className="text-xs">Tâches critiques</div>
        </div>
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-3 text-center text-white shadow-lg">
          <div className="text-2xl font-bold">{stats.duree}</div>
          <div className="text-xs">Durée totale (jours)</div>
        </div>
      </div>
      
      {/* Le graphe */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        <div style={{ height: '650px', width: '100%' }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.3}
            maxZoom={1.5}
            defaultZoom={0.8}
          >
            <Controls 
              showZoom
              showFitView
              showInteractive
              position="bottom-right"
              style={{
                display: 'flex',
                gap: '8px',
                background: 'white',
                borderRadius: '12px',
                padding: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              }}
            />
            <MiniMap
              nodeStrokeWidth={3}
              zoomable
              pannable
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              }}
              nodeColor={(node) => {
                if (node.data?.est_critique) return '#ef4444';
                return '#3b82f6';
              }}
            />
            <Background 
              variant="dots" 
              gap={20} 
              size={1}
              color="#cbd5e1"
            />
          </ReactFlow>
        </div>
      </div>
      
      {/* Légende */}
      <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
        <div className="font-semibold text-sm mb-3 text-gray-700">📖 Structure MPM - Cercles divisés</div>
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500"></div>
            <span className="text-gray-600">TÔT = Début au plus tôt</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span className="text-gray-600">TARD = Début au plus tard</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-red-500"></div>
            <span className="text-gray-600">Chemin critique (rouge)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-500"></div>
            <span className="text-gray-600">Tâche critique</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-blue-500"></div>
            <span className="text-gray-600">Tâche normale</span>
          </div>
        </div>
        <div className="text-xs text-gray-400 mt-3">
          FD = Fin → Début | DD = Début → Début | FF = Fin → Fin | DF = Début → Fin
        </div>
      </div>
      
      {/* Chemin critique */}
      {schedule.resultats?.chemin_critique?.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
              <span className="font-bold text-red-800">🔥 CHEMIN CRITIQUE:</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {schedule.resultats.chemin_critique.map((task, idx) => (
                <span key={idx} className="flex items-center gap-1">
                  <span className="bg-red-100 text-red-700 font-mono font-bold px-3 py-1 rounded-full">
                    {task}
                  </span>
                  {idx < schedule.resultats.chemin_critique.length - 1 && (
                    <span className="text-red-400 text-xl">→</span>
                  )}
                </span>
              ))}
            </div>
            <span className="text-red-600 text-sm ml-auto">
              Durée totale: {stats.duree} jours
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default GraphMPM;