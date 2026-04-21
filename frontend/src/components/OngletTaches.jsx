import { useState, useEffect, useCallback } from 'react';
import { getTaches, createTache, deleteTache, calculerMPM } from '../services/api';
import { FaPlus, FaTrash, FaCalculator, FaSave, FaPlusCircle, FaTimes } from 'react-icons/fa';
import Swal from 'sweetalert2';

const OngletTaches = ({ projet, onTacheModifiee }) => {
    const [taches, setTaches] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [nouvelleTache, setNouvelleTache] = useState({ nom: '', duree: '' });
    const [loading, setLoading] = useState(false);
    const [calculEnCours, setCalculEnCours] = useState(false);

    const chargerTaches = useCallback(async () => {
        if (!projet?.id) return;
        setLoading(true);
        try {
            const response = await getTaches(projet.id);
            setTaches(response.data);
        } catch (error) {
            console.error('Erreur chargement tâches:', error);
        }
        setLoading(false);
    }, [projet?.id]);

    useEffect(() => {
        chargerTaches();
    }, [chargerTaches]);

    // Fonction principale pour créer une tâche
    const creerTache = async (resterDansFormulaire = false) => {
        if (!nouvelleTache.nom.trim()) {
            Swal.fire('Erreur', 'Le nom de la tâche est requis', 'error');
            return false;
        }
        if (!nouvelleTache.duree || parseInt(nouvelleTache.duree) <= 0) {
            Swal.fire('Erreur', 'La durée doit être un nombre positif', 'error');
            return false;
        }
        
        // Vérifier si une tâche avec le même nom existe déjà dans le projet
        const existe = taches.some(t => t.nom === nouvelleTache.nom.trim().toUpperCase());
        if (existe) {
            Swal.fire('Erreur', `Une tâche "${nouvelleTache.nom.trim().toUpperCase()}" existe déjà dans ce projet`, 'error');
            return false;
        }
        
        setLoading(true);
        try {
            await createTache(projet.id, {
                nom: nouvelleTache.nom.trim().toUpperCase(),
                duree: parseInt(nouvelleTache.duree)
            });
            
            Swal.fire({
                title: 'Succès',
                text: `Tâche "${nouvelleTache.nom.trim().toUpperCase()}" ajoutée avec succès`,
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            });
            
            // Réinitialiser le formulaire
            setNouvelleTache({ nom: '', duree: '' });
            
            if (!resterDansFormulaire) {
                setShowForm(false);
            }
            
            await chargerTaches();
            if (onTacheModifiee) onTacheModifiee();
            
            return true;
        } catch (error) {
            console.error('Erreur détaillée:', error.response?.data);
            Swal.fire('Erreur', error.response?.data?.nom?.[0] || error.response?.data?.error || 'Erreur lors de la création', 'error');
            return false;
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitAndClose = async (e) => {
        e.preventDefault();
        await creerTache(false);
    };

    const handleSubmitAndContinue = async (e) => {
        e.preventDefault();
        const success = await creerTache(true);
        if (success) {
            // Focus automatique sur le champ nom pour la prochaine saisie
            setTimeout(() => {
                const inputNom = document.getElementById('tache-nom');
                if (inputNom) inputNom.focus();
            }, 100);
        }
    };

    const handleSupprimer = async (tacheId, tacheNom) => {
        // Vérifier si la tâche a des dépendances
        const hasDependances = taches.some(t => 
            t.predecesseurs?.includes(tacheNom) || t.successeurs?.includes(tacheNom)
        );
        
        let message = `Supprimer la tâche "${tacheNom}" ?`;
        if (hasDependances) {
            message = `⚠️ Attention : La tâche "${tacheNom}" a des dépendances. Sa suppression peut casser le graphe. Confirmer ?`;
        }
        
        const result = await Swal.fire({
            title: 'Confirmation',
            text: message,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Oui, supprimer',
            cancelButtonText: 'Annuler'
        });
        
        if (result.isConfirmed) {
            setLoading(true);
            try {
                await deleteTache(tacheId);
                Swal.fire('Supprimé', `Tâche "${tacheNom}" supprimée avec succès`, 'success');
                await chargerTaches();
                if (onTacheModifiee) onTacheModifiee();
            } catch (error) {
                Swal.fire('Erreur', 'Erreur lors de la suppression', 'error');
            }
            setLoading(false);
        }
    };

    const handleCalculer = async () => {
        setCalculEnCours(true);
        try {
            const response = await calculerMPM(projet.id);
            Swal.fire({
                title: '✅ Ordonnancement calculé',
                html: `Durée totale: <strong>${response.data.resultats.duree_totale} jours</strong><br/>
                       Chemin critique: <strong>${response.data.resultats.chemin_critique.join(' → ')}</strong>`,
                icon: 'success'
            });
            await chargerTaches();
            if (onTacheModifiee) onTacheModifiee();
        } catch (error) {
            Swal.fire('Erreur', error.response?.data?.error || 'Vérifiez que vous avez des tâches et des dépendances', 'error');
        }
        setCalculEnCours(false);
    };

    return (
        <div className="space-y-4">
            <div className="card">
                <div className="flex justify-between items-center flex-wrap gap-3">
                    <h3 className="text-xl font-bold">Tâches du projet: {projet?.nom}</h3>
                    <div className="flex gap-2">
                        <button 
                            className="btn-primary flex items-center gap-2"
                            onClick={handleCalculer}
                            disabled={calculEnCours || taches.length === 0}
                        >
                            <FaCalculator /> {calculEnCours ? 'Calcul...' : 'Calculer MPM'}
                        </button>
                        <button 
                            className="btn-success flex items-center gap-2" 
                            onClick={() => {
                                setNouvelleTache({ nom: '', duree: '' });
                                setShowForm(!showForm);
                            }}
                        >
                            <FaPlus /> Ajouter
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="card bg-gray-50">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <FaPlus /> Nouvelle tâche
                    </h4>
                    <form>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Nom de la tâche *</label>
                                <input
                                    id="tache-nom"
                                    type="text"
                                    className="input-field"
                                    value={nouvelleTache.nom}
                                    onChange={(e) => setNouvelleTache({...nouvelleTache, nom: e.target.value.toUpperCase()})}
                                    placeholder="Ex: A, B, C..."
                                    autoFocus
                                />
                                <p className="text-xs text-gray-400 mt-1">
                                    Lettre majuscule recommandée
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Durée (jours) *</label>
                                <input
                                    type="number"
                                    className="input-field"
                                    value={nouvelleTache.duree}
                                    onChange={(e) => setNouvelleTache({...nouvelleTache, duree: e.target.value})}
                                    required
                                    min="1"
                                />
                            </div>
                        </div>
                        
                        {/* TROIS BOUTONS */}
                        <div className="flex gap-3 mt-4">
                            <button 
                                type="button"
                                className="btn-primary flex items-center gap-2"
                                onClick={handleSubmitAndClose}
                                disabled={loading}
                            >
                                {loading ? 'Création...' : <><FaSave /> Créer et fermer</>}
                            </button>
                            
                            <button 
                                type="button"
                                className="btn-success flex items-center gap-2"
                                onClick={handleSubmitAndContinue}
                                disabled={loading}
                                style={{ background: '#28a745' }}
                            >
                                {loading ? 'Création...' : <><FaPlusCircle /> Créer et ajouter nouveau</>}
                            </button>
                            
                            <button 
                                type="button"
                                className="btn-secondary flex items-center gap-2"
                                onClick={() => {
                                    setShowForm(false);
                                    setNouvelleTache({ nom: '', duree: '' });
                                }}
                            >
                                <FaTimes /> Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {taches.length === 0 ? (
                <div className="card text-center text-gray-500">
                    <p>Aucune tâche. Cliquez sur "Ajouter" pour commencer.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full bg-white rounded-xl shadow-md">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Nom</th>
                                <th className="px-4 py-3 text-left">Durée</th>
                                <th className="px-4 py-3 text-left">Début tôt</th>
                                <th className="px-4 py-3 text-left">Fin tôt</th>
                                <th className="px-4 py-3 text-left">Début tard</th>
                                <th className="px-4 py-3 text-left">Fin tard</th>
                                <th className="px-4 py-3 text-left">Marge</th>
                                <th className="px-4 py-3 text-left">Critique</th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {taches.map(tache => (
                                <tr key={tache.id} className={tache.est_critique ? 'bg-orange-50' : 'border-b'}>
                                    <td className="px-4 py-3 font-medium">
                                        <span className={`inline-block w-8 h-8 rounded-full text-center leading-8 font-bold text-white
                                            ${tache.est_critique ? 'bg-red-500' : 'bg-blue-500'}`}>
                                            {tache.nom}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">{tache.duree} j</td>
                                    <td className="px-4 py-3">{tache.date_debut_plus_tot ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_fin_plus_tot ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_debut_plus_tard ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_fin_plus_tard ?? '—'}</td>
                                    <td className="px-4 py-3">
                                        {tache.marge !== null && tache.marge !== undefined ? (
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold
                                                ${tache.marge === 0 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                                                {tache.marge}
                                            </span>
                                        ) : '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        {tache.est_critique ? 
                                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                                CRITIQUE
                                            </span> : '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <button 
                                            className="text-red-600 hover:text-red-800 transition-colors"
                                            onClick={() => handleSupprimer(tache.id, tache.nom)}
                                            title="Supprimer la tâche"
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
            
            {/* Petit résumé */}
            {taches.length > 0 && (
                <div className="text-xs text-gray-400 text-center pt-2">
                    📊 {taches.length} tâche(s) au total
                    {taches.filter(t => t.est_critique).length > 0 && 
                        ` | 🔥 ${taches.filter(t => t.est_critique).length} tâche(s) critique(s)`}
                </div>
            )}
        </div>
    );
};

export default OngletTaches;