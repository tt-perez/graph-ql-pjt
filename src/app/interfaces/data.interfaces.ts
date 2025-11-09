export interface Character {
  id: string;
  name: string;
  status: string;
  species: string;
  type: string;
  gender: string;
  image: string;
  created: string;
  origin: Location;
  location: Location;
  isFavorite?: boolean;
}

export interface Location {
  name: string;
  type?: string;
  dimension?: string;
  residents?: Character[];
}

export interface CharactersResponse {
  characters: {
    info: {
      count: number;
      pages: number;
      next: number | null;
      prev: number | null;
    };
    results: Character[];
  };
}

export interface CharacterResponse {
  character: Character;
}

export interface FavoriteCharacter {
  characterId: string;
  name: string;
  image: string;
  addedAt: Date;
}