import { useState, useEffect, useCallback } from 'react';
import { getTaches, getDependances, createDependance, deleteDependance } from '../services/api';
import { FaPlus, FaTrash, FaCheck, FaTimes, FaSave, FaPlusCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';

const OngletDependances = ({ projet, onDependanceModifiee }) => {
    const [taches, setTaches] = useState([]);
    const [dependances, setDependances] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [tacheSource, setTacheSource] = useState('');
    const [tachesCibles, setTachesCibles] = useState([]);
    const [typeLien, setTypeLien] = useState('fin_debut');
    const [decalage, setDecalage] = useState(0);
    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const chargerDonnees = useCallback(async () => {
        if (!projet?.id) return;
        setLoading(true);
        try {
            const [tachesRes, depRes] = await Promise.all([
                getTaches(projet.id),
                getDependances(projet.id)
            ]);
            setTaches(tachesRes.data);
            setDependances(depRes.data);
        } catch (error) {
            console.error('Erreur chargement données:', error);
        }
        setLoading(false);
    }, [projet?.id]);

    useEffect(() => {
        chargerDonnees();
    }, [chargerDonnees]);

    const getDependancesExistantes = (sourceId) => {
        return dependances
            .filter(dep => dep.tache_source === parseInt(sourceId))
            .map(dep => dep.tache_cible);
    };

    const handleToggleCible = (tacheId) => {
        if (tachesCibles.includes(tacheId)) {
            setTachesCibles(tachesCibles.filter(id => id !== tacheId));
        } else {
            setTachesCibles([...tachesCibles, tacheId]);
        }
    };

    const handleSelectAll = () => {
        const autresTaches = taches.filter(t => t.id !== parseInt(tacheSource)).map(t => t.id);
        if (tachesCibles.length === autresTaches.length) {
            setTachesCibles([]);
        } else {
            setTachesCibles(autresTaches);
        }
    };

    // Fonction principale pour créer les dépendances
    const creerDependances = async (resterDansFormulaire = false) => {
        if (!tacheSource) {
            Swal.fire('Erreur', 'Veuillez sélectionner une tâche source', 'error');
            return false;
        }
        
        if (tachesCibles.length === 0) {
            Swal.fire('Erreur', 'Veuillez sélectionner au moins une tâche successeur', 'error');
            return false;
        }
        
        if (tachesCibles.includes(parseInt(tacheSource))) {
            Swal.fire('Erreur', 'Une tâche ne peut pas être son propre successeur', 'error');
            return false;
        }
        
        setIsSubmitting(true);
        
        let successCount = 0;
        let errorCount = 0;
        let createdDeps = [];
        
        for (const tacheCibleId of tachesCibles) {
            const existe = dependances.some(
                dep => dep.tache_source === parseInt(tacheSource) && 
                       dep.tache_cible === tacheCibleId
            );
            
            if (existe) {
                errorCount++;
                continue;
            }
            
            try {
                const response = await createDependance(projet.id, {
                    tache_source: parseInt(tacheSource),
                    tache_cible: tacheCibleId,
                    type_lien: typeLien,
                    decalage: decalage
                });
                successCount++;
                createdDeps.push(response.data);
            } catch (error) {
                errorCount++;
                console.error('Erreur création dépendance:', error);
            }
        }
        
        if (successCount > 0) {
            Swal.fire({
                title: 'Succès',
                html: `${successCount} dépendance(s) ajoutée(s) avec succès.<br/>
                       ${errorCount > 0 ? `${errorCount} déjà existante(s).` : ''}`,
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });
        } else if (errorCount > 0) {
            Swal.fire('Info', 'Les dépendances sélectionnées existent déjà', 'info');
        }
        
        await chargerDonnees();
        if (onDependanceModifiee) onDependanceModifiee();
        
        setIsSubmitting(false);
        
        if (!resterDansFormulaire) {
            // Fermer le formulaire et réinitialiser
            setTacheSource('');
            setTachesCibles([]);
            setTypeLien('fin_debut');
            setDecalage(0);
            setShowForm(false);
        } else {
            // Réinitialiser seulement la sélection des cibles pour continuer
            setTachesCibles([]);
            // Garder la même tâche source et les mêmes paramètres
        }
        
        return successCount > 0;
    };

    const handleSubmitAndClose = async (e) => {
        e.preventDefault();
        await creerDependances(false);
    };

    const handleSubmitAndContinue = async (e) => {
        e.preventDefault();
        await creerDependances(true);
    };

    const handleSupprimer = async (depId) => {
        const result = await Swal.fire({
            title: 'Confirmation',
            text: 'Supprimer cette dépendance ?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Oui, supprimer'
        });
        
        if (result.isConfirmed) {
            setLoading(true);
            try {
                await deleteDependance(depId);
                Swal.fire('Supprimé', 'Dépendance supprimée avec succès', 'success');
                await chargerDonnees();
                if (onDependanceModifiee) onDependanceModifiee();
            } catch (error) {
                Swal.fire('Erreur', 'Erreur lors de la suppression', 'error');
            }
            setLoading(false);
        }
    };

    const handleSupprimerToutesSource = async (sourceId, sourceNom) => {
        const depsASupprimer = dependances.filter(dep => dep.tache_source === sourceId);
        
        if (depsASupprimer.length === 0) {
            Swal.fire('Info', 'Aucune dépendance pour cette tâche', 'info');
            return;
        }
        
        const result = await Swal.fire({
            title: 'Confirmation',
            text: `Supprimer toutes les dépendances de la tâche ${sourceNom} (${depsASupprimer.length} dépendance(s)) ?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Oui, tout supprimer'
        });
        
        if (result.isConfirmed) {
            setLoading(true);
            let successCount = 0;
            for (const dep of depsASupprimer) {
                try {
                    await deleteDependance(dep.id);
                    successCount++;
                } catch (error) {
                    console.error('Erreur suppression:', error);
                }
            }
            Swal.fire('Supprimé', `${successCount} dépendance(s) supprimée(s)`, 'success');
            await chargerDonnees();
            if (onDependanceModifiee) onDependanceModifiee();
            setLoading(false);
        }
    };

    const tacheSourceObj = taches.find(t => t.id === parseInt(tacheSource));
    const tachesDisponibles = taches.filter(t => t.id !== parseInt(tacheSource));
    const dependancesExistantes = tacheSource ? getDependancesExistantes(tacheSource) : [];

    return (
        <div className="space-y-4">
            <div className="card">
                <div className="flex justify-between items-center flex-wrap gap-3">
                    <h3 className="text-xl font-bold">Dépendances du projet: {projet?.nom}</h3>
                    <button 
                        className="btn-success flex items-center gap-2" 
                        onClick={() => {
                            setTacheSource('');
                            setTachesCibles([]);
                            setShowForm(!showForm);
                        }}
                    >
                        <FaPlus /> Ajouter des dépendances
                    </button>
                </div>
            </div>

            {showForm && taches.length >= 2 && (
                <div className="card bg-gray-50">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <FaPlus /> Ajouter des dépendances (multi-sélection)
                    </h4>
                    <p className="text-sm text-gray-500 mb-4">
                        Sélectionnez une tâche source, puis cochez toutes les tâches qui en dépendent.
                    </p>
                    
                    <form>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Colonne gauche : Sélection de la source */}
                            <div className="lg:col-span-1">
                                <label className="block text-sm font-medium mb-2 text-gray-700">
                                    📌 Tâche source (prédécesseur) *
                                </label>
                                <select
                                    className="input-field"
                                    value={tacheSource}
                                    onChange={(e) => {
                                        setTacheSource(e.target.value);
                                        setTachesCibles([]);
                                    }}
                                    required
                                >
                                    <option value="">-- Sélectionner une tâche --</option>
                                    {taches.map(t => (
                                        <option key={t.id} value={t.id}>
                                            {t.nom} (durée: {t.duree}j)
                                        </option>
                                    ))}
                                </select>
                                
                                {tacheSource && (
                                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                        <div className="text-sm font-semibold text-blue-700">
                                            Dépendances existantes:
                                        </div>
                                        {dependancesExistantes.length > 0 ? (
                                            <div className="text-xs text-blue-600 mt-1">
                                                {dependancesExistantes.map(id => {
                                                    const t = taches.find(tc => tc.id === id);
                                                    return t ? t.nom : '';
                                                }).filter(Boolean).join(', ')}
                                            </div>
                                        ) : (
                                            <div className="text-xs text-blue-500 mt-1">Aucune</div>
                                        )}
                                    </div>
                                )}
                            </div>
                            
                            {/* Colonne droite : Checkboxes des successeurs */}
                            <div className="lg:col-span-2">
                                {tacheSource ? (
                                    <>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-sm font-medium text-gray-700">
                                                ☑️ Tâches successeurs (cocher plusieurs)
                                            </label>
                                            <button
                                                type="button"
                                                onClick={handleSelectAll}
                                                className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                            >
                                                {tachesCibles.length === tachesDisponibles.length ? (
                                                    <>Décocher tout</>
                                                ) : (
                                                    <>Tout cocher</>
                                                )}
                                            </button>
                                        </div>
                                        
                                        <div className="border border-gray-200 rounded-lg bg-white p-3 max-h-64 overflow-y-auto">
                                            {tachesDisponibles.length === 0 ? (
                                                <p className="text-gray-500 text-sm text-center py-4">
                                                    Aucune autre tâche disponible
                                                </p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {tachesDisponibles.map(tache => {
                                                        const estDejaDependante = dependancesExistantes.includes(tache.id);
                                                        const estSelectionnee = tachesCibles.includes(tache.id);
                                                        
                                                        return (
                                                            <label
                                                                key={tache.id}
                                                                className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors
                                                                    ${estSelectionnee ? 'bg-green-50 border border-green-300' : 'hover:bg-gray-50'}
                                                                    ${estDejaDependante ? 'opacity-50 bg-gray-100' : ''}`}
                                                            >
                                                                <div className="flex items-center gap-3 flex-1">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={estSelectionnee}
                                                                        onChange={() => handleToggleCible(tache.id)}
                                                                        disabled={estDejaDependante}
                                                                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                                                                    />
                                                                    <div className="flex-1">
                                                                        <div className="font-medium text-gray-800">
                                                                            {tache.nom}
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">
                                                                            Durée: {tache.duree} jours
                                                                        </div>
                                                                    </div>
                                                                    {estDejaDependante && (
                                                                        <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">
                                                                            déjà dépendante
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div className="mt-2 text-xs text-gray-500">
                                            ✅ {tachesCibles.length} tâche(s) sélectionnée(s)
                                        </div>
                                    </>
                                ) : (
                                    <div className="border border-gray-200 rounded-lg bg-gray-100 p-8 text-center text-gray-500">
                                        Sélectionnez d'abord une tâche source
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        {/* Paramètres communs */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-4 border-t border-gray-200">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700">
                                    Type de dépendance
                                </label>
                                <select
                                    className="input-field"
                                    value={typeLien}
                                    onChange={(e) => setTypeLien(e.target.value)}
                                >
                                    <option value="fin_debut">Fin → Début (standard)</option>
                                    <option value="debut_debut">Début → Début</option>
                                    <option value="fin_fin">Fin → Fin</option>
                                    <option value="debut_fin">Début → Fin</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700">
                                    Décalage (jours)
                                </label>
                                <input
                                    type="number"
                                    className="input-field"
                                    value={decalage}
                                    onChange={(e) => setDecalage(parseInt(e.target.value) || 0)}
                                    min="0"
                                />
                                <p className="text-xs text-gray-400 mt-1">
                                    Délai entre les deux tâches
                                </p>
                            </div>
                        </div>
                        
                        {/* TROIS BOUTONS */}
                        <div className="flex gap-3 mt-6">
                            <button 
                                type="button"
                                className="btn-primary flex items-center gap-2"
                                onClick={handleSubmitAndClose}
                                disabled={isSubmitting || tachesCibles.length === 0}
                            >
                                {isSubmitting ? 'Création...' : <><FaSave /> Créer et fermer</>}
                            </button>
                            
                            <button 
                                type="button"
                                className="btn-success flex items-center gap-2"
                                onClick={handleSubmitAndContinue}
                                disabled={isSubmitting || tachesCibles.length === 0}
                                style={{ background: '#28a745' }}
                            >
                                {isSubmitting ? 'Création...' : <><FaPlusCircle /> Créer et ajouter nouveau</>}
                            </button>
                            
                            <button 
                                type="button"
                                className="btn-secondary flex items-center gap-2"
                                onClick={() => {
                                    setShowForm(false);
                                    setTacheSource('');
                                    setTachesCibles([]);
                                }}
                            >
                                <FaTimes /> Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {showForm && taches.length < 2 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800">
                    ⚠️ Il faut au moins 2 tâches pour créer des dépendances. Ajoutez des tâches d'abord.
                </div>
            )}

            {/* Tableau des dépendances existantes */}
            {dependances.length === 0 ? (
                <div className="card text-center text-gray-500">
                    <p>Aucune dépendance. Ajoutez des relations entre les tâches.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full bg-white rounded-xl shadow-md">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Tâche source</th>
                                <th className="px-4 py-3 text-center"></th>
                                <th className="px-4 py-3 text-left">Tâches successeur</th>
                                <th className="px-4 py-3 text-left">Type</th>
                                <th className="px-4 py-3 text-left">Décalage</th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                const grouped = {};
                                dependances.forEach(dep => {
                                    if (!grouped[dep.tache_source]) {
                                        grouped[dep.tache_source] = {
                                            source_id: dep.tache_source,
                                            source_nom: dep.tache_source_nom,
                                            cibles: [],
                                            type_lien: dep.type_lien,
                                            decalage: dep.decalage
                                        };
                                    }
                                    grouped[dep.tache_source].cibles.push({
                                        id: dep.id,
                                        nom: dep.tache_cible_nom,
                                        cible_id: dep.tache_cible
                                    });
                                });
                                
                                return Object.values(grouped).map((group, idx) => (
                                    <tr key={idx} className="border-b hover:bg-gray-50">
                                        <td className="px-4 py-3 font-medium align-top">
                                            {group.source_nom}
                                        </td>
                                        <td className="px-4 py-3 text-center align-top">→</td>
                                        <td className="px-4 py-3 align-top">
                                            <div className="flex flex-wrap gap-1">
                                                {group.cibles.map((cible, cidx) => (
                                                    <span key={cidx} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded-full text-sm">
                                                        {cible.nom}
                                                        <button
                                                            onClick={() => {
                                                                const depToDelete = dependances.find(
                                                                    d => d.tache_source === group.source_id && 
                                                                         d.tache_cible === cible.cible_id
                                                                );
                                                                if (depToDelete) handleSupprimer(depToDelete.id);
                                                            }}
                                                            className="text-red-500 hover:text-red-700 ml-1"
                                                        >
                                                            <FaTrash className="w-3 h-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            {group.type_lien === 'fin_debut' ? 'Fin → Début' :
                                             group.type_lien === 'debut_debut' ? 'Début → Début' :
                                             group.type_lien === 'fin_fin' ? 'Fin → Fin' : 'Début → Fin'}
                                        </td>
                                        <td className="px-4 py-3 align-top">{group.decalage} j</td>
                                        <td className="px-4 py-3 align-top">
                                            <button 
                                                className="text-red-600 hover:text-red-800 flex items-center gap-1 text-sm"
                                                onClick={() => handleSupprimerToutesSource(group.source_id, group.source_nom)}
                                            >
                                                <FaTrash /> Tout supprimer
                                            </button>
                                        </td>
                                    </tr>
                                ));
                            })()}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default OngletDependances;