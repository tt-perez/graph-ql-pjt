import { Injectable, inject, signal } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Character, CharactersResponse, CharacterResponse, FavoriteCharacter } from '../interfaces/data.interfaces';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private apollo = inject(Apollo);
  private _favoriteCharacters = signal<FavoriteCharacter[]>(this.loadFavoritesFromStorage());

  getCharacters(page: number = 1): Observable<CharactersResponse> {
    const GET_CHARACTERS = gql`
      query GetCharacters($page: Int!) {
        characters(page: $page) {
          info {
            count
            pages
            next
            prev
          }
          results {
            id
            name
            status
            species
            type
            gender
            image
            origin {
              name
            }
            location {
              name
            }
          }
        }
      }
    `;

    return this.apollo.watchQuery<CharactersResponse>({
      query: GET_CHARACTERS,
      variables: { page }
    }).valueChanges.pipe(
      map(result => result.data as CharactersResponse)
    );
  }

  getCharacterById(id: string): Observable<Character> {
    const GET_CHARACTER = gql`
      query GetCharacter($id: ID!) {
        character(id: $id) {
          id
          name
          status
          species
          type
          gender
          image
          created
          origin {
            name
            type
            dimension
          }
          location {
            name
            type
            dimension
          }
        }
      }
    `;

    return this.apollo.watchQuery<CharacterResponse>({
      query: GET_CHARACTER,
      variables: { id }
    }).valueChanges.pipe(
      map(result => (result.data as CharacterResponse).character)
    );
  }

  searchCharacters(name: string): Observable<CharactersResponse> {
    const SEARCH_CHARACTERS = gql`
      query SearchCharacters($name: String!) {
        characters(filter: { name: $name }) {
          info {
            count
            pages
            next
            prev
          }
          results {
            id
            name
            status
            species
            type
            gender
            image
          }
        }
      }
    `;

    return this.apollo.watchQuery<CharactersResponse>({
      query: SEARCH_CHARACTERS,
      variables: { name }
    }).valueChanges.pipe(
      map(result => result.data as CharactersResponse)
    );
  }
  
    addToFavorites(character: Character): void {
    const favorites = this._favoriteCharacters();
    
    // Verificar si ya existe
    const favoriteExists = favorites.some((fav: FavoriteCharacter) => fav.characterId === character.id);
    
    if (!favoriteExists) {
      const newFavorite: FavoriteCharacter = {
        characterId: character.id,
        name: character.name,
        image: character.image,
        addedAt: new Date()
      };
      
      const updatedFavorites = [...favorites, newFavorite];
      this._favoriteCharacters.set(updatedFavorites);
      this.saveFavoritesToStorage(updatedFavorites);
    }
  }

  // MUTATION: Remover de favoritos
  removeFromFavorites(characterId: string): void {
    const favorites = this._favoriteCharacters();
    const updatedFavorites = favorites.filter((fav: FavoriteCharacter) => fav.characterId !== characterId);
    
    this._favoriteCharacters.set(updatedFavorites);
    this.saveFavoritesToStorage(updatedFavorites);
  }

  // QUERY: Obtener favoritos
  getFavorites(): FavoriteCharacter[] {
    return this._favoriteCharacters();
  }

  // QUERY: Verificar si es favorito
  isFavorite(characterId: string): boolean {
    return this._favoriteCharacters().some((fav: FavoriteCharacter) => fav.characterId === characterId);
  }

  // MUTATION: Limpiar todos los favoritos
  clearAllFavorites(): void {
    this._favoriteCharacters.set([]);
    this.saveFavoritesToStorage([]);
  }

  // Helpers para localStorage
  private saveFavoritesToStorage(favorites: FavoriteCharacter[]): void {
    localStorage.setItem('rickMortyFavorites', JSON.stringify(favorites));
  }

  private loadFavoritesFromStorage(): FavoriteCharacter[] {
    try {
      const stored = localStorage.getItem('rickMortyFavorites');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }
}