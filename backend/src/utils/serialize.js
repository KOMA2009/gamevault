export const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

export function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function averageRating(reviews) {
  if (!reviews?.length) return 0;
  const sum = reviews.reduce((total, review) => total + review.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}

export function serializeReview(review) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    userId: review.userId,
    gameId: review.gameId,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    user: review.user
      ? { id: review.user.id, name: review.user.name }
      : undefined,
    game: review.game
      ? { id: review.game.id, title: review.game.title, imageUrl: review.game.imageUrl }
      : undefined,
  };
}

export function serializeGameSummary(game) {
  const { reviews, ...rest } = game;
  return {
    ...rest,
    averageRating: averageRating(reviews),
    reviewCount: reviews?.length ?? 0,
  };
}

export function serializeGameDetails(game) {
  const reviews = (game.reviews ?? []).map((review) => serializeReview(review));
  return {
    id: game.id,
    title: game.title,
    description: game.description,
    developer: game.developer,
    publisher: game.publisher,
    releaseYear: game.releaseYear,
    platform: game.platform,
    imageUrl: game.imageUrl,
    genreId: game.genreId,
    createdAt: game.createdAt,
    updatedAt: game.updatedAt,
    genre: game.genre,
    averageRating: averageRating(game.reviews),
    reviewCount: reviews.length,
    reviews,
  };
}
