import { useEffect, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Container,
  CssBaseline,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import {
  Link as RouterLink,
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router';

const API = 'https://www.themealdb.com/api/json/v1/1';
const SAVED_KEY = 'recipe-finder-saved';

const theme = createTheme({
  palette: {
    primary: { main: '#a33d24' },
    background: { default: '#fffaf5' },
  },
});

function RecipeCard({ recipe, saved, onToggleSaved }) {
  return (
    <Card>
      <CardMedia
        component="img"
        height="190"
        image={recipe.strMealThumb}
        alt={recipe.strMeal}
      />
      <CardContent>
        <Typography variant="h6" component="h2">
          {recipe.strMeal}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap' }}>
          <Button
            component={RouterLink}
            to={`/recipe/${recipe.idMeal}`}
            variant="contained"
            sx={{ minHeight: 44 }}
          >
            View recipe
          </Button>

          <Button
            onClick={() => onToggleSaved(recipe)}
            sx={{ minHeight: 44 }}
          >
            {saved ? '★ Remove saved' : '☆ Save'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function SearchPage({ savedRecipes, onToggleSaved }) {
  const [ingredient, setIngredient] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  async function searchRecipes(event) {
    event.preventDefault();

    const searchTerm = ingredient.trim().replace(/\s+/g, '_');

    if (searchTerm.length < 2) {
      setError('Enter an ingredient with at least 2 letters.');
      setRecipes([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setError('');
    setRecipes([]);
    setHasSearched(true);

    try {
      const response = await fetch(
        `${API}/filter.php?i=${encodeURIComponent(searchTerm)}`
      );

      if (!response.ok) {
        throw new Error('The recipe service had a problem. Try again.');
      }

      const data = await response.json();
      setRecipes(data.meals || []);
    } catch {
      setError('Could not load recipes. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" component="h1">
        Find a recipe
      </Typography>
      <Typography>Search using one ingredient, such as chicken or potato.</Typography>

      <Box component="form" onSubmit={searchRecipes}>
        <Stack spacing={2}>
          <TextField
            label="Ingredient"
            value={ingredient}
            onChange={(event) => setIngredient(event.target.value)}
            placeholder="For example: chicken"
            inputProps={{ minLength: 2 }}
            fullWidth
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{ minHeight: 48, alignSelf: 'flex-start' }}
          >
            {loading ? 'Searching…' : 'Search recipes'}
          </Button>
        </Stack>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {loading && <Alert severity="info">Loading recipes…</Alert>}

      {hasSearched && !loading && !error && recipes.length === 0 && (
        <Alert severity="info">No recipes found. Try another ingredient.</Alert>
      )}

      <List
        aria-label="Recipe search results"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          gap: 2,
          p: 0,
        }}
      >
        {recipes.map((recipe) => (
          <ListItem key={recipe.idMeal} disablePadding>
            <RecipeCard
              recipe={recipe}
              saved={savedRecipes.some(
                (item) => item.idMeal === recipe.idMeal
              )}
              onToggleSaved={onToggleSaved}
            />
          </ListItem>
        ))}
      </List>
    </Stack>
  );
}

function RecipeDetailsPage({ savedRecipes, onToggleSaved }) {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecipe() {
      setLoading(true);
      setError('');
      setRecipe(null);

      try {
        const response = await fetch(`${API}/lookup.php?i=${id}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Could not load this recipe. Try again.');
        }

        const data = await response.json();

        if (!data.meals?.[0]) {
          throw new Error('Recipe not found.');
        }

        setRecipe(data.meals[0]);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Could not load this recipe.');
        }
      } finally {
        setLoading(false);
      }
    }

    loadRecipe();
    return () => controller.abort();
  }, [id]);

  const ingredients = recipe
    ? Array.from({ length: 20 }, (_, index) => {
        const number = index + 1;
        const name = recipe[`strIngredient${number}`]?.trim();
        const amount = recipe[`strMeasure${number}`]?.trim();
        return name ? `${amount || ''} ${name}`.trim() : null;
      }).filter(Boolean)
    : [];

  const isSaved = recipe && savedRecipes.some(
    (item) => item.idMeal === recipe.idMeal
  );

  if (loading) return <Alert severity="info">Loading recipe…</Alert>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!recipe) return <Alert severity="info">Recipe not found.</Alert>;

  return (
    <Stack spacing={2}>
      <Button component={RouterLink} to="/" sx={{ alignSelf: 'flex-start' }}>
        ← Back to search
      </Button>

      <Typography variant="h4" component="h1">
        {recipe.strMeal}
      </Typography>

      <CardMedia
        component="img"
        image={recipe.strMealThumb}
        alt={recipe.strMeal}
        sx={{ maxHeight: 360, borderRadius: 2, objectFit: 'cover' }}
      />

      <Button
        variant="outlined"
        onClick={() => onToggleSaved(recipe)}
        sx={{ alignSelf: 'flex-start', minHeight: 44 }}
      >
        {isSaved ? '★ Remove from saved' : '☆ Save recipe'}
      </Button>

      <Typography variant="h5" component="h2">Ingredients</Typography>
      <List>
        {ingredients.map((item, index) => (
          <ListItem key={index} disablePadding>
            <ListItemText primary={item} />
          </ListItem>
        ))}
      </List>

      <Typography variant="h5" component="h2">Instructions</Typography>
      <Typography sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
        {recipe.strInstructions}
      </Typography>
    </Stack>
  );
}

function SavedPage({ savedRecipes, onToggleSaved }) {
  return (
    <Stack spacing={2}>
      <Typography variant="h4" component="h1">Saved recipes</Typography>

      {savedRecipes.length === 0 ? (
        <Alert severity="info">
          No saved recipes yet. Save one from search results.
        </Alert>
      ) : (
        <List
          aria-label="Saved recipes"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: 2,
            p: 0,
          }}
        >
          {savedRecipes.map((recipe) => (
            <ListItem key={recipe.idMeal} disablePadding>
              <RecipeCard
                recipe={recipe}
                saved
                onToggleSaved={onToggleSaved}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Stack>
  );
}

export default function App() {
  const [savedRecipes, setSavedRecipes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedRecipes));
  }, [savedRecipes]);

  function toggleSaved(recipe) {
    setSavedRecipes((current) => {
      const alreadySaved = current.some(
        (item) => item.idMeal === recipe.idMeal
      );

      return alreadySaved
        ? current.filter((item) => item.idMeal !== recipe.idMeal)
        : [...current, recipe];
    });
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Recipe Finder
          </Typography>
          <Button color="inherit" component={RouterLink} to="/">
            Search
          </Button>
          <Button color="inherit" component={RouterLink} to="/saved">
            Saved
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        <Routes>
          <Route
            path="/"
            element={
              <SearchPage
                savedRecipes={savedRecipes}
                onToggleSaved={toggleSaved}
              />
            }
          />
          <Route
            path="/recipe/:id"
            element={
              <RecipeDetailsPage
                savedRecipes={savedRecipes}
                onToggleSaved={toggleSaved}
              />
            }
          />
          <Route
            path="/saved"
            element={
              <SavedPage
                savedRecipes={savedRecipes}
                onToggleSaved={toggleSaved}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Container>
    </ThemeProvider>
  );
}
