from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import Projet, Tache, Dependance
from .serializers import ProjetSerializer, TacheSerializer, DependanceSerializer
from .mpm_calculator import MPMScheduler

# ========== PROJETS ==========
@api_view(['GET'])
def liste_projets(request):
    projets = Projet.objects.all().order_by('-date_creation')
    serializer = ProjetSerializer(projets, many=True)
    return Response(serializer.data)

@api_view(['GET'])
def detail_projet(request, id):
    projet = get_object_or_404(Projet, id=id)
    serializer = ProjetSerializer(projet)
    return Response(serializer.data)

@api_view(['POST'])
def creer_projet(request):
    serializer = ProjetSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PUT'])
def modifier_projet(request, id):
    projet = get_object_or_404(Projet, id=id)
    serializer = ProjetSerializer(projet, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def supprimer_projet(request, id):
    projet = get_object_or_404(Projet, id=id)
    projet.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
def calculer_ordonnancement(request, id):
    projet = get_object_or_404(Projet, id=id)
    taches = Tache.objects.filter(projet=projet)
    dependances = Dependance.objects.filter(projet=projet)
    
    if not taches.exists():
        return Response({'error': 'Aucune tâche dans ce projet'}, status=status.HTTP_400_BAD_REQUEST)
    
    scheduler = MPMScheduler(projet, taches, dependances)
    resultats = scheduler.calculer()
    
    # Sauvegarde des résultats
    for tache in taches:
        tache.save()
    
    projet.duree_totale = resultats['duree_totale']
    projet.chemin_critique = ','.join(resultats['chemin_critique'])
    projet.save()
    
    # Sérialisation
    taches_serializer = TacheSerializer(taches, many=True)
    dependances_serializer = DependanceSerializer(dependances, many=True)
    
    return Response({
        'projet': ProjetSerializer(projet).data,
        'taches': taches_serializer.data,
        'dependances': dependances_serializer.data,  # CRUCIAL pour les flèches !
        'resultats': resultats
    })

# ========== TÂCHES ==========
@api_view(['GET'])
def liste_taches(request, projet_id):
    projet = get_object_or_404(Projet, id=projet_id)
    taches = Tache.objects.filter(projet=projet)
    serializer = TacheSerializer(taches, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def ajouter_tache(request, projet_id):
    projet = get_object_or_404(Projet, id=projet_id)
    data = request.data.copy()
    data['projet'] = projet.id
    
    serializer = TacheSerializer(data=data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PUT'])
def modifier_tache(request, id):
    tache = get_object_or_404(Tache, id=id)
    serializer = TacheSerializer(tache, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def supprimer_tache(request, id):
    tache = get_object_or_404(Tache, id=id)
    tache.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

# ========== DÉPENDANCES ==========
@api_view(['GET'])
def liste_dependances(request, projet_id):
    projet = get_object_or_404(Projet, id=projet_id)
    dependances = Dependance.objects.filter(projet=projet)
    serializer = DependanceSerializer(dependances, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def ajouter_dependance(request, projet_id):
    projet = get_object_or_404(Projet, id=projet_id)
    data = request.data.copy()
    data['projet'] = projet.id
    
    try:
        tache_source = Tache.objects.get(id=data['tache_source'], projet=projet)
        tache_cible = Tache.objects.get(id=data['tache_cible'], projet=projet)
    except Tache.DoesNotExist:
        return Response({'error': 'Tâche non trouvée'}, status=status.HTTP_400_BAD_REQUEST)
    
    serializer = DependanceSerializer(data=data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def supprimer_dependance(request, id):
    dependance = get_object_or_404(Dependance, id=id)
    dependance.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)