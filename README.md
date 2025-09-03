# Online Animal Chess Game

A real-time multiplayer Animal Chess (Dou Shou Qi / Jungle Chess) game built with Node.js, Express, Socket.IO, and vanilla JavaScript.

## Features

- **Real-time multiplayer gameplay** - Play with friends in real-time using WebSocket
- **Room-based system** - Create or join rooms using unique 6-character codes
- **Complete Animal Chess rules** - Full implementation of traditional Jungle Chess rules
- **Enhanced visual experience** - Beautiful terrain styling with water, traps, and castle dens
- **Turn order selection** - Players can choose who goes first
- **Player reconnection support** - Rejoin games after temporary disconnection
- **Responsive design** - Works perfectly on desktop, tablet, and mobile devices
- **Game state persistence** - Games continue even after temporary disconnections
- **Win/lose animations** - Spectacular confetti celebrations and motivational messages
- **Multiple concurrent games** - Support for many simultaneous game rooms
- **Interactive rules guide** - Built-in game rules modal for easy learning
- **Smart hover effects** - Visual feedback for pieces, moves, and special terrain
- **Board rotation** - Red player sees the board rotated for better perspective
- **Connection status indicator** - Real-time connection monitoring

## Game Rules

Animal Chess is a traditional Chinese strategy board game for two players, played on a 7×9 board representing a jungle.

### 🏆 How to Win
1. **Enter opponent's den** - Move any of your animals into the opponent's den (center square on their side)
2. **Capture all opponent animals** - Eliminate all of the opponent's pieces

### 🦁 Animal Hierarchy (Strong → Weak)
1. **🐘 Elephant (8)** - Strongest land animal
2. **🦁 Lion (7)** - King of the jungle  
3. **🐯 Tiger (6)** - Powerful predator
4. **🐆 Leopard (5)** - Swift hunter
5. **🐺 Wolf (4)** - Pack leader
6. **🐕 Dog (3)** - Loyal companion
7. **🐱 Cat (2)** - Agile climber
8. **🐭 Rat (1)** - Smallest but clever

### 🌊 Special Rules
- **Water Squares**: Only rats can enter the blue water areas (beautifully rendered with water gradients)
- **Water Jumping**: Lions and tigers can jump over water horizontally or vertically (blocked if a rat is in the water)
- **Rat vs Elephant**: The tiny rat can capture the mighty elephant!
- **Traps**: Animals in opponent's trap squares (marked with colored borders) can be captured by any animal
- **Dens**: Animals cannot enter their own den, only the opponent's den to win
- **Victory Dens**: Each den is marked with a distinctive 🏰 castle icon and golden shimmer effects
- **Terrain Boundaries**: Animals on land cannot capture animals in water and vice versa

### 🎮 Basic Gameplay
- Animals move one square at a time (horizontally or vertically, not diagonally)
- Higher-ranked animals can capture lower-ranked animals
- Animals of the same rank can capture each other
- The game alternates turns between red and blue players
- **Visual Feedback**: Hover over pieces to see them enlarge, click to see possible moves highlighted with white dots
- **Enhanced UI**: Selected pieces glow with golden highlights, possible moves show green indicators
- **Terrain Awareness**: Different visual styles for water (blue gradients), traps (colored borders), and dens (castle icons with shimmer effects)

## Setup Instructions

### Prerequisites:
- Node.js 16.0.0 or higher
- npm (comes with Node.js)

### 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:3002`

4. **Create or join a room:**
   - Enter your name
   - Either create a new room or join an existing one with a room code
   - Share the room code with your friend to play together

## How to Play

1. **🏠 Join a Game:** Create a room or join with a room code
2. **🎯 Turn Order:** The first player (red) chooses who starts first  
3. **🎮 Make Moves:** 
   - Hover over your animals to see them enlarge
   - Click on your animal to select it (golden glow effect)
   - Click on a highlighted square with a white dot to move
   - Watch the smooth animations and visual feedback
4. **🏰 Victory Conditions:** Either enter the opponent's den (marked with 🏰 castle icon) or capture all their animals
5. **🎉 Celebrate:** Enjoy the spectacular confetti celebration if you win, or get motivated by encouragement messages!
6. **🔄 Play Again:** Click the "Play Again" button for instant rematches

## Technical Architecture

### Backend (Node.js)
- **Express.js** - Web server framework and API endpoints
- **Socket.IO** - Real-time bidirectional communication between players
- **Game Logic** - Complete Animal Chess rules engine with move validation
- **Room Management** - Create/join/leave rooms with unique codes

### Frontend (Vanilla JavaScript)
- **Game Manager** - Handles gameplay logic and board interactions
- **Room Manager** - Manages room creation, joining, and player management  
- **Socket Communication** - Real-time game state synchronization
- **Responsive UI** - Mobile-friendly interface with touch support
- **Visual Effects** - Animations, confetti, and interactive feedback

### Key Components

#### Server Side:
- `src/game/AnimalChessGame.js` - Core game logic and rules engine
- `src/controllers/GameController.js` - Game management and room handling
- `src/controllers/SocketController.js` - WebSocket event handling
- `src/routes/api.js` - REST API endpoints

#### Client Side:
- `public/components/game/game-manager.js` - Game UI and interaction logic with enhanced visual effects
- `public/components/game/game-styles.css` - Beautiful styling for board, pieces, terrain, and animations
- `public/components/room/room-manager.js` - Room management interface
- `public/components/room/room-styles.css` - Room styling with connection status indicators
- `public/components/shared/utils.js` - Shared utility functions
- `public/styles/style.css` - Global styling and responsive design

## Game States

- **Waiting** - Waiting for players to join the room
- **Turn Selection** - Players choosing who goes first  
- **Playing** - Active gameplay in progress
- **Finished** - Game completed with a winner

## Deployment

The game can be deployed to any platform that supports Node.js:

### 🌟 Render (Recommended)
- Use the included `render.yaml` configuration
- Simply connect your GitHub repository to Render
- Automatic deployment with every push

### Other Platforms:
- **Heroku**: Add `Procfile` with `web: npm start`
- **Railway**: Direct deployment from Git repository  
- **DigitalOcean App Platform**: Node.js application
- **Vercel**: Serverless Node.js deployment
- **Self-hosted**: Any VPS with Node.js support

Set the `PORT` environment variable if needed (defaults to 3002).

## Browser Support

- ✅ Chrome/Chromium 60+ (recommended)
- ✅ Firefox 55+
- ✅ Safari 12+
- ✅ Edge 79+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Development

### File Structure
```
animal-chess-game/
├── src/
│   ├── controllers/     # Game and socket controllers
│   ├── game/           # Core Animal Chess game logic
│   ├── routes/         # API routes
│   └── utils/          # Utility functions
├── public/
│   ├── components/     # Frontend modules
│   │   ├── game/       # Game-specific UI components
│   │   ├── room/       # Room management UI
│   │   └── shared/     # Shared utilities
│   ├── styles/         # CSS stylesheets
│   ├── index.html      # Main HTML file
│   └── main.js         # Main client script
├── package.json        # Dependencies and scripts
├── render.yaml         # Render deployment config
└── server.js          # Entry point
```

### 🛠️ Adding Features

1. **New Game Rules**: Modify `src/game/AnimalChessGame.js`
2. **UI Changes**: Update files in `public/components/`
3. **Visual Enhancements**: Edit `public/components/game/game-styles.css` for styling
4. **Server Logic**: Extend controllers in `src/controllers/`
5. **Animations**: Add new CSS animations and transitions in style files

### 🎨 Customization

The game features a rich visual design system making it easy to:
- Customize animal icons and piece styling (currently 42px for desktop)
- Modify terrain appearance (water gradients, trap borders, den castle effects)
- Add new visual effects and animations (hover effects, confetti, glows)
- Implement new game modes with different visual themes
- Create tournament features with enhanced UI
- Customize the color scheme and board appearance

## Troubleshooting

### Common Issues:

1. **🔌 Connection Problems**: 
   - Check that port 3002 is not blocked by firewall
   - Ensure WebSocket connections are allowed

2. **🏠 Room Not Found**: 
   - Verify the room code is correct and case-sensitive
   - Room codes expire after 1 hour of inactivity

3. **🎮 Game Not Starting**: 
   - Both players need to join before the game begins
   - Complete the turn order selection when prompted

4. **📱 Mobile Issues**: 
   - Ensure touch events are enabled in your mobile browser
   - Try refreshing the page if interface becomes unresponsive
   - Animal icons are optimized for touch interaction

5. **🎨 Visual Issues**:
   - If visual effects don't appear, try clearing browser cache
   - Ensure CSS animations are enabled in your browser settings
   - Connection status pill appears in bottom-left corner

### 🐛 Debug Mode:

Enable console logging by opening browser dev tools (F12) and monitoring the console for detailed game events and error messages.

## Performance

- **🚀 Fast**: Lightweight vanilla JavaScript with no framework overhead
- **⚡ Efficient**: Optimized Socket.IO events for minimal network traffic  
- **📱 Mobile-Optimized**: Responsive design that works great on all devices with touch-friendly controls
- **🔄 Real-time**: Sub-100ms move synchronization between players
- **🎨 Smooth Animations**: 60fps CSS animations and transitions for enhanced user experience
- **💾 Optimized Assets**: Lightweight styling with efficient CSS for fast loading

## License

MIT License - Feel free to use, modify, and distribute for your own projects.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes and test thoroughly
4. Commit your changes (`git commit -m 'Add amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## Acknowledgments

- Inspired by the traditional Chinese game Dou Shou Qi (斗獸棋)
- Built with modern web technologies for global accessibility
- Designed for both casual players and strategy game enthusiasts

---

## 🎮 Ready to Play?

**Start your jungle adventure now!** Create a room, share the code with a friend, and battle for control of the jungle! 🦁🐯

**Live Demo**: [Deploy to see your game in action]

**Questions?** Open an issue on GitHub or contribute to make the game even better!

---

*May the strongest animals win! 🏆*