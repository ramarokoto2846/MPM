from django.urls import path
from . import views

urlpatterns = [
    # Projets
    path('projets/', views.liste_projets, name='projets'),
    path('projets/<int:id>/', views.detail_projet, name='detail_projet'),
    path('projets/creer/', views.creer_projet, name='creer_projet'),
    path('projets/<int:id>/modifier/', views.modifier_projet, name='modifier_projet'),
    path('projets/<int:id>/supprimer/', views.supprimer_projet, name='supprimer_projet'),
    path('projets/<int:id>/calculer/', views.calculer_ordonnancement, name='calculer'),
    
    # Tâches
    path('projets/<int:projet_id>/taches/', views.liste_taches, name='taches'),
    path('projets/<int:projet_id>/taches/ajouter/', views.ajouter_tache, name='ajouter_tache'),
    path('taches/<int:id>/modifier/', views.modifier_tache, name='modifier_tache'),
    path('taches/<int:id>/supprimer/', views.supprimer_tache, name='supprimer_tache'),
    
    # Dépendances
    path('projets/<int:projet_id>/dependances/', views.liste_dependances, name='dependances'),
    path('projets/<int:projet_id>/dependances/ajouter/', views.ajouter_dependance, name='ajouter_dependance'),
    path('dependances/<int:id>/supprimer/', views.supprimer_dependance, name='supprimer_dependance'),
]