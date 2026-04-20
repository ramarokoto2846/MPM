import { useState, useEffect, useCallback } from 'react';
import { getTaches, getDependances, createDependance, deleteDependance } from '../services/api';
import { FaPlus, FaTrash } from 'react-icons/fa';
import Swal from 'sweetalert2';

const OngletDependances = ({ projet, onDependanceModifiee }) => {
    const [taches, setTaches] = useState([]);
    const [dependances, setDependances] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [nouvelleDependance, setNouvelleDependance] = useState({
        tache_source: '',
        tache_cible: '',
        type_lien: 'fin_debut',
        decalage: 0
    });
    const [loading, setLoading] = useState(false);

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

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!nouvelleDependance.tache_source || !nouvelleDependance.tache_cible) {
            Swal.fire('Erreur', 'Veuillez sélectionner les deux tâches', 'error');
            return;
        }
        if (nouvelleDependance.tache_source === nouvelleDependance.tache_cible) {
            Swal.fire('Erreur', 'Une tâche ne peut pas dépendre d\'elle-même', 'error');
            return;
        }
        
        setLoading(true);
        try {
            await createDependance(projet.id, nouvelleDependance);
            Swal.fire('Succès', 'Dépendance ajoutée avec succès', 'success');
            setNouvelleDependance({
                tache_source: '',
                tache_cible: '',
                type_lien: 'fin_debut',
                decalage: 0
            });
            setShowForm(false);
            await chargerDonnees();
            if (onDependanceModifiee) onDependanceModifiee();
        } catch (error) {
            Swal.fire('Erreur', error.response?.data?.error || 'Erreur lors de la création', 'error');
        }
        setLoading(false);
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

    return (
        <div className="space-y-4">
            <div className="card">
                <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold">Dépendances du projet: {projet?.nom}</h3>
                    <button className="btn-success flex items-center gap-2" onClick={() => setShowForm(!showForm)}>
                        <FaPlus /> Ajouter
                    </button>
                </div>
            </div>

            {showForm && taches.length >= 2 && (
                <div className="card bg-gray-50">
                    <h4 className="font-semibold mb-3">Nouvelle dépendance</h4>
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Tâche source (prédécesseur)</label>
                                <select
                                    className="input-field"
                                    value={nouvelleDependance.tache_source}
                                    onChange={(e) => setNouvelleDependance({...nouvelleDependance, tache_source: e.target.value})}
                                    required
                                >
                                    <option value="">-- Sélectionner --</option>
                                    {taches.map(t => (
                                        <option key={t.id} value={t.id}>{t.nom} (durée: {t.duree}j)</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Tâche cible (successeur)</label>
                                <select
                                    className="input-field"
                                    value={nouvelleDependance.tache_cible}
                                    onChange={(e) => setNouvelleDependance({...nouvelleDependance, tache_cible: e.target.value})}
                                    required
                                >
                                    <option value="">-- Sélectionner --</option>
                                    {taches.map(t => (
                                        <option key={t.id} value={t.id}>{t.nom} (durée: {t.duree}j)</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Type de dépendance</label>
                                <select
                                    className="input-field"
                                    value={nouvelleDependance.type_lien}
                                    onChange={(e) => setNouvelleDependance({...nouvelleDependance, type_lien: e.target.value})}
                                >
                                    <option value="fin_debut">Fin → Début (standard)</option>
                                    <option value="debut_debut">Début → Début</option>
                                    <option value="fin_fin">Fin → Fin</option>
                                    <option value="debut_fin">Début → Fin</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Décalage (jours)</label>
                                <input
                                    type="number"
                                    className="input-field"
                                    value={nouvelleDependance.decalage}
                                    onChange={(e) => setNouvelleDependance({...nouvelleDependance, decalage: parseInt(e.target.value) || 0})}
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 mt-4">
                            <button type="submit" className="btn-primary" disabled={loading}>
                                {loading ? 'Création...' : 'Créer'}
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                                Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {showForm && taches.length < 2 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800">
                    ⚠️ Il faut au moins 2 tâches pour créer des dépendances.
                </div>
            )}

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
                                <th className="px-4 py-3 text-left">Tâche cible</th>
                                <th className="px-4 py-3 text-left">Type</th>
                                <th className="px-4 py-3 text-left">Décalage</th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dependances.map(dep => (
                                <tr key={dep.id} className="border-b">
                                    <td className="px-4 py-3 font-medium">{dep.tache_source_nom}</td>
                                    <td className="px-4 py-3 text-center">→</td>
                                    <td className="px-4 py-3 font-medium">{dep.tache_cible_nom}</td>
                                    <td className="px-4 py-3">
                                        {dep.type_lien === 'fin_debut' ? 'Fin → Début' :
                                         dep.type_lien === 'debut_debut' ? 'Début → Début' :
                                         dep.type_lien === 'fin_fin' ? 'Fin → Fin' : 'Début → Fin'}
                                    </td>
                                    <td className="px-4 py-3">{dep.decalage} j</td>
                                    <td className="px-4 py-3">
                                        <button 
                                            className="text-red-600 hover:text-red-800"
                                            onClick={() => handleSupprimer(dep.id)}
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default OngletDependances;
