// Imports CSS, React, & Firebase
import { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, doc, setDoc, onSnapshot } from 'firebase/firestore';
import './App.css';

// PokeAPI
const API = 'https://pokeapi.co/api/v2/';
const TOTAL = 1025;

// Capitalized Pokemon names
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Formats Pokemon id numbers
function number(id) {
  return '#' + String(id).padStart(3, '0');
}

// Retrieves Pokemon data from PokeAPI
async function getPokemon(value) {
  const response = await fetch(API + 'pokemon/' + value);
  if (!response.ok) throw new Error('Pokemon not found.');
  return response.json();
}

function App() {
  // React state
  const [id, setId] = useState(1);
  const [pokemon, setPokemon] = useState(null);
  const [registered, setRegistered] = useState([]);
  const [description, setDescription] = useState('');
  const [search, setSearch] = useState('');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // Check if selected Pokemon is registered and its details are loaded
  const current = registered.find((p) => p.id === id);
  const unlocked = current && pokemon?.id === id;

  // Loads all Pokemon registered in Firebase
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'pokemon'),
      (snapshot) => {
        // Convert Firebase documents into an array
        setRegistered(snapshot.docs.map((item) => item.data()));
        setReady(true);
      },
      (error) => {
        setReady(false);
        setMessage(error.message);
      }
    );
    return unsubscribe;
  }, []);

  // Load the details for registered Pokemon.
  useEffect(() => {
    let active = true;
    setPokemon(null);
    setDescription('');
    if (!current) return;

    async function loadPokemon() {
      try {
        const data = await getPokemon(id);
        const response = await fetch(data.species.url);
        const species = await response.json();
        const entry = species.flavor_text_entries.find(
          (item) => item.language.name === 'en'
        );
        if (active) {
          setPokemon(data);
          setDescription(
            entry
              ? entry.flavor_text.replace(/\s+/g, ' ')
              : 'No description available.'
          );
        }
      } catch {
        if (active) setDescription('Unable to load Pokemon information.');
      }
    }
    loadPokemon();
    return () => {
      active = false;
    };
  }, [id, current?.id]);

  // Change the selected Pokemon and clear previous messages.
  function selectPokemon(newId) {
    setId(newId);
    setMessage('');
  }

  // Search or register using the same function.
  async function findPokemon(register) {
    const value = search.trim().toLowerCase();
    if (!value) {
      setMessage('Enter a Pokemon name or number.');
      return;
    }
    if (register && !ready) {
      setMessage('Firebase is not ready.');
      return;
    }
    if (register) setBusy(true);

    try {
      const numeric = !isNaN(value);
      const found = registered.find(
        (p) => p.name === value || (p.nickname || '').toLowerCase() === value
      );
      let newId;
      if (numeric) {
        newId = Number(value);
        if (!Number.isInteger(newId) || newId < 1 || newId > TOTAL) {
          throw new Error('Enter a number between 1 and 1025.');
        }
      } else if (!register && found) {
        newId = found.id;
      } else {
        const data = await getPokemon(value);
        newId = data.id;
      }
      if (newId < 1 || newId > TOTAL)
        throw new Error('Pokemon is outside the National Pokedex.');

      if (register) {
        if (registered.some((p) => p.id === newId))
          throw new Error('Pokemon is already registered.');
        const data = await getPokemon(newId);
        await setDoc(doc(db, 'pokemon', String(newId)), {
          id: newId,
          name: data.name,
          nickname: nickname.trim(),
          image:
            data.sprites.front_default ||
            data.sprites.other?.['official-artwork']?.front_default ||
            '',
        });
        // Clear the nickname and display the newly registered Pokemon.
        setNickname('');
        selectPokemon(newId);
        setMessage(capitalize(data.name) + ' registered!');
      } else {
        selectPokemon(newId);
      }
      setSearch('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      if (register) setBusy(false);
    }
  }

  return (
    <main>
      <h1>Pokedex Registry</h1>

      <div className="pokedex">
        {/* Left screen */}
        <section className="panel left-panel">
          <div className="header">
            <div className="blue-light"></div>
            <div className="light red"></div>
            <div className="light yellow"></div>
            <div className="light green"></div>
            <span>POKEDEX</span>
          </div>

          <div className="screen">
            <div className="screen-header">
              <strong>{number(id)}</strong>
              <small>{current ? 'REGISTERED' : 'UNREGISTERED'}</small>
            </div>

            {/* Show the Pokemon image if registered or a question mark */}
            <div className="pokemon-picture">
              {current?.image ? (
                <img src={current.image} alt={current.name} />
              ) : (
                <span className="unknown">?</span>
              )}
            </div>

            <h2>{current ? capitalize(current.name) : 'Unknown'}</h2>

            {current?.nickname && <p>Nickname: {current.nickname}</p>}

            <div className="information">
              <div className="info-row">
                <strong>Type</strong>
                <span>
                  {unlocked
                    ? pokemon.types
                        .map((t) => capitalize(t.type.name))
                        .join(' / ')
                    : '???'}
                </span>
              </div>

              <div className="info-row">
                <strong>Height</strong>
                <span>{unlocked ? pokemon.height / 10 + ' m' : '???'}</span>
              </div>

              <div className="info-row">
                <strong>Weight</strong>
                <span>{unlocked ? pokemon.weight / 10 + ' kg' : '???'}</span>
              </div>
            </div>

            <div className="description">
              <strong>DESCRIPTION</strong>
              <p>
                {current
                  ? description || 'Loading information...'
                  : 'Register this Pokemon to unlock its information.'}
              </p>
            </div>
          </div>

          <div className="speaker">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <span key={n}></span>
            ))}
          </div>
        </section>

        {/* Center hinge */}
        <div className="hinge"></div>

        {/* Right side */}
        <section className="panel right-panel">
          <div className="counter-screen">
            <strong>NATIONAL POKEDEX</strong>
            <h2>{number(id)}</h2>
            <p>
              Registered Pokemon: {registered.length} / {TOTAL}
            </p>
          </div>

          <div className="navigation">
            <button onClick={() => selectPokemon(id - 1)} disabled={id === 1}>
              ◀ Previous
            </button>

            <button
              onClick={() => selectPokemon(id + 1)}
              disabled={id === TOTAL}
            >
              Next ▶
            </button>
          </div>

          <label htmlFor="search">Pokemon name or number</label>

          <input
            id="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Enter name or number"
          />

          <label htmlFor="nickname">Nickname (optional)</label>

          <input
            id="nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Enter nickname"
            maxLength={30}
          />

          {/* True registers a Pokemon, false searches for it */}
          <div className="actions">
            <button
              className="register-button"
              onClick={() => findPokemon(true)}
              disabled={busy || !ready}
            >
              + Register
            </button>

            <button
              className="search-button"
              onClick={() => findPokemon(false)}
            >
              Search
            </button>
          </div>

          <p className="message">{message}</p>
        </section>
      </div>
    </main>
  );
}

export default App;
