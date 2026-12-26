// Crossword words and clues, written by Claude. word|clue|easier clue
// Challenge links rely on these lists: add new themes freely, but do not reorder words inside a theme.
const THEMES = {
"Christmas Time": `REINDEER|They pull a famous sleigh|Rudolph is one
SNOWMAN|He melts when it gets warm|He has a carrot nose and a hat
STOCKING|Hung by the fireplace|Filled with small presents overnight
TURKEY|Traditional Christmas roast|A large bird with stuffing
CAROL|Festive song|Silent Night is one
HOLLY|Prickly leaves with red berries|Goes with the ivy
MISTLETOE|You may be kissed beneath it|Hung over a doorway
CRACKER|It goes bang at the table|You pull it to get a paper hat
TINSEL|Shiny tree decoration|Long glittery strands
ANGEL|Often sits on top of the tree|Has wings and a halo
SLEIGH|Santa's transport|Jingle bells ride on it
CANDLE|It has a wick|Wax that gives light
PUDDING|Set alight with brandy|Dessert served after the turkey
PRESENT|Something to unwrap|A gift
ELF|Santa's little helper|Pointy-eared toy maker
STAR|The wise men followed it|It twinkles in the sky
GINGER|Spice for biscuit men|Also a hair colour
SPROUT|Small green vegetable, loved or hated|It comes from Brussels
CHIMNEY|Santa's way in|Smoke goes up it
WREATH|Ring of leaves on the front door|Round door decoration
ICE|Frozen water|You skate on it
BELL|It jingles|It rings
ROBIN|Red-breasted garden bird|Batman's partner
GRAVY|Poured over a roast dinner|Brown sauce for meat
NUTMEG|Spice grated on eggnog|Starts like a squirrel's snack
SHERRY|Drink left out for Santa|Fortified wine from Spain
MINCE|Kind of pie at Christmas|Fruit filling that sounds like meat
TOY|Santa's sack is full of them|A child plays with it`,
"In the Kitchen": `KETTLE|Boil water in it|You need it to make tea
SPOON|Stir your tea with it|Not a knife or fork
TOASTER|It makes bread brown|Slices pop out of it
RECIPE|Cooking instructions|A cook follows it step by step
OVEN|Bake a cake in here|Hot box for roasting
WHISK|Beat eggs with this|Wire tool for whipping cream
APRON|Keeps a cook's clothes clean|Tied around the waist
FRIDGE|Keeps the milk cold|Cold cupboard with a light inside
SAUCEPAN|Pot with a long handle|Heat soup in it on the hob
BUTTER|Spread it on bread|Yellow and made from cream
CINNAMON|Spice that comes in sticks|Lovely with apple pie
PEPPER|Salt's partner|It makes you sneeze
TEAPOT|It has a spout and a lid|Short and stout, in the song
CHEESE|Cheddar or Brie|Mice are said to love it
ONION|Cutting it makes you cry|Vegetable with many layers
FLOUR|Main ingredient of bread|Sounds like something in a vase
SUGAR|It makes things sweet|One lump or two?
EGG|It comes in a shell|A hen lays it
BOWL|Eat your cereal from it|Deep round dish
KNIFE|Cut with it|Fork's sharp partner
COLANDER|Drain pasta in it|Bowl full of holes
FREEZER|Home of the ice cream|Colder than a fridge
MUSTARD|Hot yellow sauce|Colonel in Cluedo
BISCUIT|Dunk it in your tea|A digestive, for example
LADLE|Serve soup with it|Big deep spoon
TIMER|It tells you when the cake is done|Counts down the minutes
JAM|Put it on a scone|Strawberry spread
SINK|Wash the dishes here|It has taps and a plug`,
"On Holiday": `SUITCASE|Pack your clothes in it|It often has wheels
PASSPORT|Show it at the border|Travel document with your photo
BEACH|Sandy place by the sea|Build sandcastles here
AIRPORT|Planes take off here|Heathrow is one
POSTCARD|Wish you were here!|Send it home with a stamp
CAMERA|Take pictures with it|Say cheese!
SUNHAT|Keeps the sun off your face|Worn on the head in summer
ISLAND|Land with water all round|Crete is one
HOTEL|Stay the night here|It has a reception and rooms
TICKET|You need it to board|Shown to the train guard
SWIMMING|What you do in the pool|Front crawl, for example
TENT|Sleep in it when camping|It has pegs and poles
MUSEUM|See old treasures here|The Louvre is one
VILLAGE|Smaller than a town|YMCA was sung by the ___ People
SEAGULL|It may steal your chips|Noisy white seaside bird
SANDALS|Open summer shoes|Not worn with socks, they say
MAP|It shows you the way|X marks the spot on it
FERRY|Boat that carries cars|It crosses the Channel
TRAIN|It runs on rails|It stops at stations
TOWEL|Dry yourself with it|Lay it on a sunbed
MOUNTAIN|Everest is one|Very high hill
SOUVENIR|Something to remember a trip by|Fridge magnet, perhaps
PICNIC|Meal on a blanket|Outdoor lunch from a basket
SEA|Salty water|Fish swim in it
ICECREAM|Cold treat in a cone|Vanilla is a favourite
TAN|Brown skin from the sun|Colour you hope to bring home
GUIDE|Leads the tour|Person who shows you round
PIER|Seaside walkway over the water|Brighton has a famous one`,
"Animals": `ELEPHANT|It has a trunk|Largest animal on land
GIRAFFE|Tallest animal|It has a very long neck
PENGUIN|Bird in a dinner jacket|It swims but cannot fly
RABBIT|It lives in a burrow|Hops and loves carrots
HEDGEHOG|Prickly garden visitor|Rolls up into a spiky ball
TIGER|Big cat with stripes|It came to tea
ZEBRA|Black and white grazer|Stripy like a crossing
DOLPHIN|Clever, playful sea animal|Flipper was one
SQUIRREL|It buries nuts|Red or grey tree climber
OTTER|Playful river swimmer|Sounds like more hot
TORTOISE|It beat the hare|Slow, with a shell
HORSE|You can ride it|It lives in a stable
OWL|Wise night bird|It says twit twoo
FOX|Sly animal with a bushy tail|Red relative of the dog
SHEEP|It gives us wool|Count them to fall asleep
LION|King of the jungle|Big cat with a mane
CAMEL|Ship of the desert|It has one or two humps
KANGAROO|Australian jumper|Carries its baby in a pouch
DONKEY|Eeyore is one|Long ears, says hee-haw
BADGER|Black and white and lives in a sett|Striped face, comes out at night
FROG|It starts life as a tadpole|Green and croaks
GOAT|Billy or nanny|Bearded farm animal
SPIDER|It spins a web|Eight legs
WHALE|Largest animal in the sea|Moby Dick was one
CROCODILE|Reptile with a fearsome smile|Captain Hook feared one
BEE|It makes honey|Buzzing insect
PARROT|Bird that can talk|Sits on a pirate's shoulder
MOUSE|Small animal with a long tail|Mickey is one`,
"In the Garden": `WHEELBARROW|One-wheeled garden cart|Push it by two handles
SPADE|Dig with it|Also a suit in cards
TULIP|Spring flower from Holland|Amsterdam is famous for this flower
ROSE|Flower with thorns|Red one for Valentine's Day
WORM|It wriggles in the soil|The early bird catches it
LADYBIRD|Red beetle with black spots|Insect that should fly away home
GREENHOUSE|Glass home for tomatoes|Warm glass building for plants
HEDGE|Row of bushes trimmed neatly|Living green fence
LAWN|Mow it at the weekend|The grass around a house
DAISY|Little white flower for a chain|He loves me, he loves me not
SEED|Plant it and wait|A new plant grows from it
HOSE|Water comes out of it|Long rubber tube for watering
WEED|Unwanted plant|Dandelion, to most gardeners
COMPOST|Rotted peelings and leaves|Heap that feeds the soil
SHED|Home of the lawnmower|Small wooden garden building
BUTTERFLY|It was once a caterpillar|Insect with beautiful wings
LAVENDER|Purple plant with a lovely scent|Used in little bags for the linen
RAKE|Gather leaves with it|Tool with a row of teeth
SNAIL|Slow creature with a shell|It leaves a silvery trail
POND|Home for goldfish|Small pool of water
SUNFLOWER|Tall and yellow, turns to the light|Van Gogh painted them in a vase
BENCH|Sit here and enjoy the view|Seat for two or three
GNOME|Little man with a fishing rod|Pointy-hatted garden ornament
IVY|It climbs up walls|The holly's partner
TOMATO|Red fruit used as a vegetable|Main part of ketchup
PETAL|Coloured part of a flower|Confetti can be made of these`,
"At the Seaside": `SANDCASTLE|Build it with a bucket|The tide washes it away
LIGHTHOUSE|It warns ships at night|Tall tower with a bright lamp
CRAB|It walks sideways|It has pincers
SHELL|Hold it to your ear|She sells them by the shore
WAVE|Surfers wait for one|You also do this to say goodbye
DECKCHAIR|Striped folding seat|Tricky to put up on the sand
BUCKET|Partner of the spade|Carry water in it
ANCHOR|It keeps a ship in place|Heavy iron hook on a chain
HARBOUR|Safe place for boats|Where fishing boats tie up
SEAWEED|Slimy green stuff on the beach|It is wrapped around sushi
STARFISH|It has five arms|Creature shaped like a night light in the sky
PEBBLE|Small round stone|Brighton beach is full of them
SURFER|He stands up on a board|She rides the waves
TIDE|It goes in and out twice a day|The moon moves it
CLIFF|Dover has famous white ones|Steep rock face
JELLYFISH|It can sting a swimmer|Wobbly see-through sea creature
CHIPS|Fish's hot partner|Best with salt and vinegar
DUNE|Hill of sand|Grassy sand hill behind the beach
SAILOR|Popeye is one|Person who works on a ship
PARASOL|It gives shade on the beach|Umbrella against the sun
MERMAID|Half woman, half fish|Ariel is one
BOAT|It floats|Row, row, row it
SALT|Sea water is full of it|It goes with pepper
LIFEGUARD|He watches the swimmers|She rescues people from the water
SHARK|Jaws was one|Big fish with sharp teeth
NET|Catch fish in it|Tennis players hit over one`,
"Food and Drink": `SANDWICH|Named after an earl|Two slices with a filling
CHOCOLATE|Easter eggs are made of it|Sweet brown treat from cocoa
BANANA|Yellow fruit with a peel|Monkeys love it
LEMONADE|Fizzy summer drink|Sour fruit makes this sweet drink
PANCAKE|Toss it in the pan|Shrove Tuesday treat
COFFEE|Espresso, for instance|Morning drink made from beans
SAUSAGE|Bangers and mash has this|Meat in a skin
PINEAPPLE|Spiky tropical fruit|Some people put it on pizza
SPAGHETTI|Long thin pasta|Served with bolognese
CURRY|Spicy Indian dish|Tikka masala is one
SOUP|Eat it with a spoon|Starter often made of tomato
HONEY|Made by bees|Winnie the Pooh loves it
POTATO|Chips are made from it|It comes mashed or roasted
WINE|Red, white or rosé|Drink made from grapes
YOGHURT|Creamy, often with fruit|Greek kind goes with honey
OMELETTE|Beaten and fried breakfast|You must break eggs to make one
CARROT|Orange vegetable|It helps you see in the dark, they say
STRAWBERRY|Served with cream at Wimbledon|Red fruit with seeds outside
MILK|It comes from a cow|White drink
BREAD|Baker's main product|Toast starts as this
TRIFLE|Layered pudding with custard|Sherry, sponge, jelly and cream
SCONE|Served with jam and cream|Cream tea needs it
PEAR|Green fruit, narrow at the top|Partridge's tree
RICE|Paella is made with it|White grains thrown at weddings
BACON|Crispy with eggs|Breakfast from a pig
TEA|Britain's favourite hot drink|Earl Grey is one
PIE|Pastry with a filling|Apple is a favourite kind`,
"Around Britain": `LONDON|Capital city on the Thames|Big Ben is here
SCOTLAND|Land of kilts and whisky|Edinburgh is its capital
STONEHENGE|Ancient circle on Salisbury Plain|Very old ring of huge rocks
CASTLE|Windsor has a royal one|Home with towers and a moat
THAMES|River through Oxford|Tower Bridge crosses it
WALES|Its flag has a red dragon|Cardiff is its capital
CORNWALL|Home of the pasty|County at the south-west tip
OXFORD|City with a famous university|Rival of Cambridge
KENT|The Garden of England|County that has Dover
YORK|City with a famous Minster|The old one, not the new American one
BATH|City with Roman spas|You can also wash in it
DEVON|County famous for cream teas|Cornwall's neighbour
QUEEN|Victoria was one|She wears a crown
CRICKET|Game played at Lord's|Bat, ball and wickets
PUB|The Red Lion, perhaps|Place for a pint
LIVERPOOL|The Beatles came from here|City on the Mersey
KILT|Scotsman's skirt|Tartan clothing
UMBRELLA|Never leave home without it|It keeps the rain off
BAGPIPES|Scottish wind instrument|A piper plays them
PALACE|Buckingham is one|Home fit for a king
TAXI|Black cab in the capital|Hail one to get a lift
BRIGHTON|Seaside city with a pavilion|South coast resort near Hove
LEEDS|Large Yorkshire city|Its football club is United
MOOR|Open land covered in heather|Dart or Ex can come before it
TOWER|The Crown Jewels are kept in one|The London one has ravens
DOVER|Its white cliffs are famous|Port facing Calais
NESSIE|Monster of a Scottish loch|Shy creature of the Highlands`,
"Music": `PIANO|It has black and white keys|Elton John plays it
GUITAR|It has six strings|Eric Clapton's instrument
BEATLES|John, Paul, George and Ringo|They sang Yesterday
VIOLIN|Play it with a bow|Small string instrument under the chin
DRUM|Hit it with sticks|Ringo played these
TRUMPET|Louis Armstrong's instrument|Loud brass instrument
CHOIR|Group of singers|They sing in church
OPERA|Pavarotti sang it|Musical play in Italian, often
ABBA|They sang Dancing Queen|Swedish group of Waterloo fame
FLUTE|Silver wind instrument|Mozart wrote of a magic one
CONDUCTOR|He waves a baton|She leads the orchestra
SONG|It has words and a tune|What a singer sings
HARP|Angels play it|Tall instrument with many strings
RADIO|Listen to the charts on it|The Archers are on it
CONCERT|Live performance|You buy a ticket to hear a band
ORCHESTRA|Violins, horns and more together|Large group that plays symphonies
MOZART|Composer born in Salzburg|His first name was Wolfgang
ELVIS|The King of rock and roll|Presley of Graceland
CELLO|Bigger than a violin, played sitting|It stands between the knees
ACCORDION|Squeeze it to play|Instrument of French cafés
WALTZ|Dance in three-four time|The Blue Danube is one
QUEEN|Freddie Mercury's band|They sang Bohemian Rhapsody
TUNE|Hum it|Melody
JAZZ|Music born in New Orleans|Ella Fitzgerald's style
NOTE|Do, re or mi|Also a short letter
ORGAN|It has pipes in a church|Large church instrument
BASS|Lowest male voice|Deep-sounding guitar`,
"Sport and Games": `FOOTBALL|Eleven a side and one goalkeeper each|The World Cup is about this
TENNIS|It is played at Wimbledon|Game, set and match
GOLF|You need clubs and a tee|Tiger Woods plays it
REFEREE|He blows the whistle|She shows the red card
CHESS|Game with kings and queens|Checkmate ends it
RUGBY|Played with an oval ball|Sport with scrums and tries
DARTS|Shout one hundred and eighty!|Throw them at a round board
MARATHON|Race of twenty-six miles|Very long run
SNOOKER|Pot the black at the end|Table game with coloured balls
GOAL|Score one|The ball in the back of the net
RACKET|Hit a tennis ball with it|It also means a loud noise
MEDAL|Gold, silver or bronze|Winner's prize on a ribbon
SKIING|Going downhill in the snow|Sport with two long boards
BOXING|Muhammad Ali's sport|Fighting with gloves on
ROWING|Oxford and Cambridge compete in it|Racing boats with oars
STADIUM|Wembley is one|Big place to watch a match
UMPIRE|He sits high beside the court|The judge in cricket
CARDS|Bridge is played with them|Pack of fifty-two
DOMINO|Tile with dots|Pizza chain shares its name
POOL|Swimmers race in it|Game like snooker in pubs
BALL|Kick it, throw it or hit it|Cinderella went to one
TEAM|Group of players|There is no I in it
SADDLE|Sit on it to ride|Seat on a horse
SCRABBLE|Make words from letter tiles|Board game for word lovers
OLYMPICS|Games with five rings|Held every four years
KITE|Fly it on a windy day|It has a tail and a string
BOWLS|Gentle game on a green|Drake played it before the Armada`,
"Whatever the Weather": `RAINBOW|Seven colours in the sky|There's gold at the end of it
THUNDER|It follows lightning|Loud noise in a storm
UMBRELLA|Mary Poppins flew with one|Put it up when it rains
SNOW|White flakes|Make a man of it
SUNSHINE|What we want on holiday|Bright and warm weather
CLOUD|White fluffy thing in the sky|Every one has a silver lining
WIND|It blows|Sailing boats need it
FOG|It makes driving difficult|Thick mist
STORM|Very rough weather|One in a teacup is nothing much
FROST|White on the windows in winter|Jack nips at your nose
FORECAST|Tomorrow's weather, today|It comes after the news
PUDDLE|Splash in it with wellies|Small pool after rain
ICICLE|It hangs from the gutter in winter|Frozen drip
HURRICANE|Very violent storm|Type of storm that gets a name
DRIZZLE|Light rain|Lemon cake topping
WELLIES|Rubber boots|Worn in the mud
TEMPERATURE|Measured in degrees|A thermometer shows it
HAIL|Little balls of ice|It can dent your car
RAINCOAT|It keeps you dry in a shower|Waterproof clothing
BREEZE|Gentle wind|Light and pleasant puff of air
HOT|Like a summer's day|Opposite of cold
COLD|Like January|It makes you shiver, or sneeze
SKY|It is blue on a good day|Look up and see it
SUNSET|The end of the day|Red sky in the evening
LIGHTNING|Flash in a storm|It never strikes twice, they say
DEW|Morning drops on the grass|Wet lawn at dawn
SLEET|Half rain, half snow|Wet wintry shower`,
"Around the House": `SOFA|Sit here to watch television|Another word for couch
CUSHION|Soft thing on the couch|Pillow for a chair
CURTAIN|Close it at night|It hangs at the window
CARPET|It covers the floor|Aladdin's could fly
LAMP|It gives light|A genie lived in one
STAIRS|Go up them to bed|A slinky goes down them
WINDOW|Look out through it|It is made of glass
BATHROOM|Brush your teeth here|Room with a shower
MIRROR|It shows your face|The wicked queen talked to hers
BLANKET|Keep warm under it|Woolly cover on a bed
CLOCK|It tells the time|It has hands but no arms
TELEPHONE|It rings|Bell invented it
PILLOW|Rest your head on it|Feathers fly when children fight with it
DOOR|Knock on it|Open it when the bell rings
WARDROBE|Hang your clothes in it|Way into Narnia
VACUUM|Clean the floor with it|Hoover
KEY|It opens the lock|It is also on a piano
DRAWER|Socks live here|Pull it open
BED|Sleep in it|It has a mattress
FIREPLACE|Logs burn here|Santa arrives here
TABLE|Dinner is served on it|It has four legs but cannot walk
CHAIR|Seat with a back|Goldilocks broke one
BROOM|Sweep with it|A witch rides it
IRON|It takes out the creases|Also a metal
ATTIC|Old boxes are stored here|Room under the roof
SOAP|Wash your hands with it|Television serial
CANDLE|Light it when the power fails|It stands on a birthday cake`,
"Greek Islands": `CRETE|Largest of the Greek islands|The Minotaur lived here
SANTORINI|White houses and blue domes|Famous for its volcano and sunsets
OLIVE|Small fruit pressed for oil|Green or black, with a stone
FETA|Crumbly white cheese|It goes in a Greek salad
DONKEY|Animal that carries you uphill|Eeyore is one
FERRY|It takes you from port to port|Boat with room for cars
OUZO|Aniseed drink|It turns cloudy with water
TAVERNA|Eat moussaka here|Greek restaurant
RHODES|A giant statue once stood here|Island of the Colossus
TEMPLE|Zeus was worshipped here|Old building with columns
CORFU|The Durrells lived here|Green island near Albania
HARBOUR|Yachts are moored here|Place where boats are safe
SUNSET|Best watched with a glass of wine|End of the day in red and gold
MYTHS|Tales of gods and heroes|Hercules is in these old stories
BEACH|Lie here with a book|Sand beside the sea
OCTOPUS|It has eight arms|Hung up to dry by the sea
MOUSSAKA|Baked dish with aubergine|Greek cousin of lasagne
WINDMILL|Mykonos has a white row of them|It turns in a breeze
GOAT|Its milk makes cheese|Animal with a beard and a bell
SALAD|Tomato, cucumber and onion|Healthy cold dish
CHAPEL|Small white church|Little place to pray
ZEUS|King of the gods|He threw thunderbolts
HONEY|Pour it over yoghurt|Sweet gift from the bees
BLUE|Colour of the flag, with white|Colour of the sea
ATHENS|Capital on the mainland|City of the Acropolis
SNORKEL|Breathe through it under water|Tube for looking at fish
KOS|Island where Hippocrates was born|Sounds like a crisp lettuce`,
"Birds": `BLACKBIRD|Four and twenty in a pie|The Beatles sang about it
EAGLE|Large bird of prey|America's bald symbol
SWAN|Graceful white water bird|The ugly duckling became one
DUCK|It quacks|Feed it at the pond
PEACOCK|It shows off its tail|Proud bird with eyes on its feathers
SPARROW|Small brown town bird|Captain Jack of the Caribbean
PIGEON|Trafalgar Square was full of them|It can carry a message home
WOODPECKER|It hammers on trees|Woody is a cartoon one
FLAMINGO|Pink bird that stands on one leg|Alice played croquet with it
SEAGULL|It steals your chips|Bird at the seaside
NEST|Home made of twigs|Eggs are laid in it
FEATHER|Light as one|It tickles
STORK|It brings babies, they say|White bird with long red legs
PUFFIN|Seabird with a colourful beak|Also a publisher of children's books
CUCKOO|It lives in a clock|It lays its eggs in other birds' homes
RAVEN|The Tower of London keeps them|Large black bird
SWALLOW|It flies south for the winter|What you do after chewing
WING|A bird has two|It is needed to fly
BEAK|A bird eats with it|Toucans have a big one
MAGPIE|One for sorrow, two for joy|Black and white thief
OSTRICH|Largest bird, but it cannot fly|It hides its head in the sand, they say
KINGFISHER|Bright blue diver|River bird whose name starts with royalty
GOOSE|It lays golden eggs in a story|Mother of nursery rhymes
HEN|Mother of chicks|She lays your breakfast
CANARY|Small yellow singer|Tweety is one
TURKEY|Christmas dinner|Also a country
WREN|Tiny bird with a cocked tail|Architect of St Paul's`,
"From Head to Toe": `ELBOW|It bends your arm|Joint halfway up the arm
KNEE|Go down on one to propose|Joint in the middle of the leg
SHOULDER|Heads come before these in the song|A parrot may sit on it
FINGER|You have ten, with thumbs|It wears a ring
NOSE|You smell with it|Rudolph's is red
TONGUE|You taste with it|Stick it out at the doctor's
HEART|It beats|Shape for Valentine's Day
STOMACH|It rumbles when you are hungry|Your lunch goes here
EYEBROW|Raise one in surprise|Hair above where you see
ANKLE|Footballers often twist it|Joint above the foot
THUMB|Hitchhikers stick it out|Tom of fairy tale size
CHIN|A beard grows on it|Lowest part of the face
TEETH|The dentist looks at them|You bite with them
MOUSTACHE|Hair on the upper lip|Hercule Poirot is proud of his
EAR|You hear with it|Van Gogh lost part of one
HAIR|The barber cuts it|It grows on your head
SMILE|Say cheese|Happy look on a face
FOOT|It goes in a shoe|Twelve inches
NECK|Wear a scarf round it|A giraffe has a long one
BRAIN|You think with it|It is inside your skull
CHEEK|Kiss someone here|You turn the other one
SKELETON|All your bones together|It may be in the cupboard
MUSCLE|Popeye's arm has a big one|Exercise makes it grow
WRIST|Your watch goes here|It joins the hand to the arm
TOE|This little piggy went to market|Stub it on the bed
FRECKLE|Small brown spot from the sun|Redheads often have these on their face
LEG|Break one, says the actor|A table has four`,
"Films and Books": `POPCORN|Eat it at the cinema|Snack that goes bang in the pan
DRACULA|Count who avoids garlic|Famous vampire
HOBBIT|Bilbo Baggins is one|Small person with hairy feet
BOND|Shaken, not stirred|Agent 007
SHERLOCK|Watson's clever friend|Detective Holmes
PADDINGTON|Bear from Peru|Bear who loves marmalade
LIBRARY|Borrow a book here|Quiet building full of books
CINEMA|See a film on the big screen|Odeon, for example
TITANIC|Film about a ship and an iceberg|Leonardo and Kate were on board
AUTHOR|Person who writes books|Agatha Christie, for instance
MATILDA|Clever girl by Roald Dahl|She has a kind Miss Honey
BAMBI|Disney's young deer|Thumper is his friend
POIROT|Belgian detective|He uses his little grey cells
OSCAR|Golden film award|Wilde the writer
GRINCH|He stole Christmas|Green and grumpy
PAGE|Turn it to read on|Leaf in a book
HAMLET|To be or not to be|Prince of Denmark
SHREK|Green ogre|He lives in a swamp with a talking donkey
WIZARD|Gandalf is one|Oz had one
ACTOR|Hugh Grant is one|He plays a part
ALICE|She fell down a rabbit hole|Girl in Wonderland
DISNEY|Mickey Mouse's creator|He built a famous theme park
STORY|Once upon a time|Tale told at bedtime
POTTER|Harry with the scar|Beatrix who wrote Peter Rabbit
SCROOGE|Bah, humbug!|Dickens's miser
COMIC|Beano or Dandy|Funny paper with pictures
JAWS|Film that kept people out of the sea|Spielberg's shark`,
"Getting Around": `BICYCLE|It has two wheels and pedals|A bike in full
AEROPLANE|It flies you abroad|It has wings and a pilot
TRACTOR|Farmer's vehicle|It pulls a plough
AMBULANCE|It rushes you to hospital|Vehicle with a siren
HELICOPTER|It can hover|Aircraft with spinning blades on top
MOTORWAY|The M25 is one|Big road with no traffic lights
STATION|Trains stop here|King's Cross is one
SUBMARINE|The Beatles had a yellow one|Boat that goes under water
TRAM|It runs on rails in the street|Blackpool still has it
BUS|Red double-decker|You wait ages, then three come
LORRY|Big goods vehicle|Americans call it a truck
SCOOTER|Vespa is one|Child's toy with two small wheels
DRIVER|He holds the steering wheel|Person behind the wheel
PETROL|Fill up the car with it|Fuel
ROCKET|It takes you to the moon|Also a salad leaf
CANOE|Paddle in it|Narrow boat for one or two
TUNNEL|Road through a mountain|There is light at the end of it
BRIDGE|It crosses a river|Also a card game
WHEEL|A car has four|It goes round and round
GARAGE|The car sleeps here|Place to get your car fixed
YACHT|Rich person's boat|Sailing boat for pleasure
CARAVAN|Home on holiday behind the car|Tow it to a campsite
VAN|Delivery vehicle|White one with a man
ROUNDABOUT|Give way to the right here|Circular junction
BRAKE|Press it to stop|Middle pedal
BALLOON|Go up in its basket|Float away over the fields in it
SLEDGE|Children go downhill on it|Transport for the snow`,
"What's My Job?": `BAKER|He makes bread|She gets up early for the rolls
TEACHER|She works in a classroom|He marks your homework
DOCTOR|Go to him when you are ill|An apple a day keeps her away
FARMER|He keeps cows|Old MacDonald was one
PLUMBER|He mends leaking pipes|Super Mario's trade
HAIRDRESSER|Cut and blow-dry, madam?|She works with scissors and a comb
POSTMAN|Pat and his black and white cat|He brings the letters
NURSE|Florence Nightingale was one|She cares for patients
DENTIST|Open wide, please|He looks at your teeth
BUILDER|Bob can fix it|She puts up houses
PILOT|He flies a plane|She sits in the cockpit
JUDGE|He wears a wig in court|She passes sentence
PAINTER|Rembrandt was one|He works with a brush
CHEF|Jamie Oliver is one|Restaurant cook
WAITER|He brings your meal|Give him a tip
BUTCHER|He sells meat|Between the baker and the grocer
GARDENER|She plants flowers for a living|Monty Don is one
FIREMAN|He slides down a pole|Sam is a famous one
VET|Doctor for animals|Take your sick cat to her
DETECTIVE|He solves crimes|Morse was one
CLOWN|He works in a circus|Funny man with a red nose
FLORIST|She sells bouquets|Buy your roses here
CARPENTER|He works with wood|Joseph's trade
MINER|He digs for coal|Worker deep under the ground
TAILOR|He makes suits|He works with needle and thread
SPY|Secret agent|James Bond is one
ASTRONAUT|Neil Armstrong was one|She works in space`,
"What to Wear": `TROUSERS|Two legs and a belt|Americans call them pants
SLIPPERS|Comfy shoes for indoors|Cinderella's were glass
GLOVES|They keep your fingers warm|Boxers and gardeners wear them
SCARF|Wrap it round your neck|Knitted and long in winter
PYJAMAS|Wear them in bed|Night clothes
JUMPER|Knitted top|Woolly thing your gran makes
SOCKS|One always goes missing in the wash|They go on before the shoes
HAT|Top or bowler|It goes on your head
CARDIGAN|Knitwear with buttons|Woolly that opens at the front
BOOTS|Puss wore them|Wear them in the rain
SKIRT|Mini or pleated|It hangs from the waist
SHIRT|It has a collar and cuffs|Worn under a tie
TIE|Father's Day present|It is knotted at the neck
JEANS|Blue denim|Levi's are famous ones
BUTTON|Fasten your coat with it|Push it to start a machine
ZIP|It closes your jacket|It has teeth and goes up and down
DRESS|A bride wears a white one|Marilyn's blew up in the wind
APRON|The cook wears it|It protects from splashes
BELT|It holds up your jeans|Fasten your seat one
NECKLACE|String of pearls|Jewellery round the throat
RAINCOAT|Good for wet weather|Mackintosh
BIKINI|Two-piece for the beach|Itsy bitsy yellow polka dot
SANDALS|Romans wore them|Summer shoes
POCKET|Keep your keys in it|Pick one and you're a thief
SHOE|The old woman lived in one|Put it on your foot
WIG|False hair|A judge wears one
WAISTCOAT|Third part of a suit|Sleeveless, worn under a jacket`,
"Winter Warmers": `SNOWBALL|Throw it at your friend|Round, white and cold in the hand
FIREPLACE|Cosy spot with burning logs|The mantelpiece is above it
MITTENS|The three little kittens lost theirs|They have no separate fingers
SCARF|Snowman's neckwear|Wear it around your neck
COCOA|Hot bedtime drink|Chocolatey and served in a mug
SKATES|Boots for the ice|They have blades
JANUARY|First month|Month after Christmas
BLANKET|Snuggle under it|Warm cover
SOUP|Hot lunch in a bowl|Tomato or chicken
IGLOO|House of snow|An Inuit builds it
PENGUIN|Antarctic bird|Happy Feet was one
SLEDGE|Ride it down a snowy hill|Husky dogs pull it
FEBRUARY|Shortest month|It has twenty-eight days
ICE|It makes the pavement slippery|It comes in cubes
CASSEROLE|Slow-cooked stew|One-pot meal from the oven
RADIATOR|It heats the room|Dry your socks on it
SKI|Slide down the Alps on it|One of a pair on the slopes
SNOWFLAKE|No two are the same|It has six points
LOG|Put another one on the fire|Piece of wood
TEAPOT|Its cosy keeps it warm|Fill it with boiling water
POLAR|Kind of white bear|Like the North or South Pole
SHOVEL|Clear the drive with it|Dig snow with it
STEW|Hearty meat dish|Irish dish with lamb
NIGHT|It is long in December|Opposite of day
ROBIN|It poses on a spade for cards|Bird with a red breast
CRUMPET|Toasted, with butter in the holes|Teatime treat full of holes
COAT|Hang it in the hall|Warm outer clothing`,
"Spring and Easter": `DAFFODIL|Yellow flower of Wales|Wordsworth saw a host of them
LAMB|Young sheep|Mary had a little one
BUNNY|He brings chocolate eggs|Child's word for a rabbit
CHICK|Fluffy yellow baby bird|It hatches from an egg
BLOSSOM|Pink flowers on a cherry tree|Trees are covered in it in April
BONNET|Easter hat|Also the front lid of a car
APRIL|Month of showers|It starts with a fools' day
BASKET|Collect your eggs in it|Woven thing with a handle
CROCUS|Early purple or yellow flower|It gives us saffron
NEST|A robin builds one|Twigs and moss with eggs in
TULIP|Dutch spring flower|Bulb flower shaped like a cup
PANCAKES|Eaten on Shrove Tuesday|Best with lemon and sugar
SUNDAY|Day of roast dinner|Easter falls on it
CLEANING|Spring job with a mop|Making the house spotless
CHOCOLATE|Sweet stuff for eggs|Cadbury makes it
HATCH|Come out of an egg|What a chick does
MARCH|Mad as its hare|Third month
FROG|It lays spawn in the pond|It might turn into a prince
BUD|A flower before it opens|Rose in waiting
LADYBIRD|Spotted garden beetle|Red insect with dots
HOP|Move like a rabbit|Jump on one leg
CARROT|The Easter rabbit's lunch|Orange root
GRASS|It needs its first mow|It is always greener next door
PUDDLE|Peppa Pig jumps in it|April showers leave this
PRIMROSE|Pale yellow woodland flower|Its evening kind makes oil
CROSS|It is on a hot bun|Angry
EGG|Hunt for it in the garden|Humpty Dumpty was one`,
"Harvest and Halloween": `PUMPKIN|Carve a face in it|Cinderella's coach
WITCH|She flies on a broomstick|She has a black cat and a cauldron
SCARECROW|Dorothy met one without a brain|Straw man in the field
CONKER|Shiny brown nut on a string|It falls from a horse chestnut
GHOST|It says boo|Casper is a friendly one
ACORN|A mighty oak grows from it|Squirrel's treasure
BONFIRE|Lit on the fifth of November|Guy Fawkes burns on it
MUSHROOM|It may have a red and white cap|Grows in damp woods, good on toast
APPLE|Bob for one|It fell on Newton
SPIDER|Incy Wincy|Its web hangs in the corner
OCTOBER|Month of Halloween|Tenth month
BROOMSTICK|Harry Potter's transport|Fly on it with a pointy hat
LEAF|It turns brown and falls|It grows on a tree
BAT|It sleeps upside down|Cricketer's tool
HARVEST|Farmers bring it in|Gathering the crops
SKELETON|Rattling bag of bones|Bony party costume
SQUIRREL|It hides nuts for winter|Bushy-tailed tree climber
MASK|It hides your face|Zorro wears one
CAULDRON|Double, double, toil and trouble|Big pot for potions
RAKE|Tool for fallen leaves|Garden tool with teeth
MOON|Werewolves howl at it|It is sometimes full
CHESTNUT|Roast it on an open fire|Brown nut sold hot in the street
SWEETS|Trick or treat gets you these|Bad for your teeth
OWL|It hoots at night|Hedwig was one
CROW|Black bird that caws|What a cockerel does
FOG|It rolls in on spooky nights|You cannot see far in it
SPARKLER|Write your name with it in the dark|Hand-held firework`,
"Around the World": `PARIS|City of the Eiffel Tower|Capital of France
AUSTRALIA|Land of kangaroos|Sydney is there
EGYPT|Land of the pharaohs|The Nile runs through it
VENICE|City with canals for streets|Take a gondola here
JAPAN|Land of sushi and Mount Fuji|Tokyo is its capital
PYRAMID|Tomb in the desert|Building with a pointed top
AMSTERDAM|Canals, bikes and tulips|Capital of the Netherlands
SAFARI|See lions on this trip|African holiday with a jeep
SPAIN|Land of flamenco|Barcelona is there
DESERT|The Sahara is one|Hot, dry and sandy
ROME|It was not built in a day|City of the Colosseum
INDIA|The Taj Mahal is here|Land of curry
IRELAND|The Emerald Isle|Dublin is its capital
CHINA|It has a Great Wall|Cups can be made of it
ITALY|Country shaped like a boot|Home of pizza
PANDA|It eats bamboo|Black and white bear
VOLCANO|Vesuvius is one|Mountain that erupts
GLOBE|Round map|Shakespeare's theatre
CANADA|Its flag has a maple leaf|America's northern neighbour
ALPS|Mountains of Switzerland|Mont Blanc is there
BERLIN|A wall divided it|Capital of Germany
FLAG|Every country has one|The Union Jack is one
NORWAY|Land of fjords|Oslo is its capital
KOALA|It sleeps in a eucalyptus tree|Cuddly Australian animal
BRAZIL|Home of samba|It has Rio de Janeiro
RUSSIA|Largest country|Moscow is its capital
EVEREST|Highest mountain|Hillary reached its top in 1953`,
"Back in Time": `VICTORIA|Queen with Prince Albert|She was not amused
DINOSAUR|T. rex was one|Jurassic Park is full of them
KNIGHT|He wore shining armour|Lancelot was one
VIKING|He came by longship|Raider from Scandinavia
ROMAN|Hadrian was one|Like Julius Caesar
CLEOPATRA|Queen of the Nile|Mark Antony loved her
CASTLE|It has a drawbridge|Bouncy one for children
HENRY|He had six wives|The Eighth was a fat king
NELSON|He stands on a column|Admiral of Trafalgar
PIRATE|He has a patch and a parrot|Captain Hook is one
TITANIC|It hit an iceberg in 1912|Unsinkable ship that sank
SWORD|Knight's weapon|Arthur pulled one from a stone
CHURCHILL|Wartime leader with a cigar|We shall fight on the beaches, he said
CROWN|It is worn at a coronation|The king's headgear
MUMMY|Wrapped up in ancient Egypt|What a child calls her mother
NAPOLEON|He lost at Waterloo|French emperor with a hand in his coat
COLUMBUS|He sailed west in 1492|He reached America by mistake
CAVEMAN|Fred Flintstone was one|He lived in the Stone Age
SHIELD|It protects you in battle|Partner of the sword
MUSEUM|Look at old things here|The British one has the Rosetta Stone
KING|Arthur or Charles|He sits on a throne
TELEGRAM|It came with good or bad news, stop|Short message before the phone
WAR|Opposite of peace|Conflict between countries
HORSE|Troy had a wooden one|Transport before the car
RATION|Wartime share of food|You needed a book of coupons for it
JOUST|Fight with lances on horseback|Knights' contest
OLD|Like all these things|Not new`,
"Stars and Science": `TELESCOPE|Look at the stars through it|Galileo used one
PLANET|Mars is one|The Earth is one
MAGNET|It sticks to the fridge|It attracts iron
ROCKET|Three, two, one, lift off!|Firework or spaceship
SATURN|Planet with rings|It gives its name to a day
COMPUTER|It has a keyboard and a mouse|Laptop, for instance
EINSTEIN|E equals mc squared|Genius with wild white hair
MOON|One small step for man|It is not made of cheese
ROBOT|Mechanical helper|R2-D2 is one
GRAVITY|It keeps your feet on the ground|Things fall because of it
ASTRONAUT|Tim Peake is one|Person in a space suit
OXYGEN|We breathe it|Gas that we need to live
COMET|Halley's comes every 76 years|One of Santa's reindeer
BATTERY|It powers the torch|It is often flat when you need it
VENUS|Goddess of love|Planet next to ours
LASER|Very thin beam of light|James Bond was nearly cut by one
ATOM|Tiny building block of everything|Very small particle
DARWIN|He studied finches and evolution|Naturalist on the Beagle
EARTH|Our home|Third rock from the sun
SUN|The nearest star|It rises in the east
INVENTOR|Edison was one|Wallace, with his dog Gromit
MICROSCOPE|It makes tiny things look big|Scientist looks at germs through it
MARS|The red one|Chocolate bar
ALIEN|E.T. was one|Little green man
GALAXY|The Milky Way is one|Huge group of stars
SPACE|The final frontier|Astronauts go there
ICE|Solid water|It melts at zero degrees`,
"Fairy Tales": `CINDERELLA|She lost a glass slipper|She had two ugly sisters
DRAGON|It breathes fire|St George killed one
PRINCESS|She slept on a pea|Daughter of a king
WOLF|He huffed and he puffed|He pretended to be Grandma
RAPUNZEL|She let down her long hair|Girl in the tower
GIANT|He lived up the beanstalk|Fee-fi-fo-fum
FROG|Kiss it and see|Green prince in disguise
DWARF|Grumpy or Sneezy|Snow White lived with seven
CASTLE|Sleeping Beauty slept here|Royal home
FAIRY|Tinker Bell is one|She takes your tooth
WAND|Wave it to do magic|Wizard's stick
GOLDILOCKS|She ate the bears' porridge|Girl with yellow curls
PORRIDGE|Too hot, too cold, just right|Breakfast made of oats
WITCH|She lived in a gingerbread house|Hansel and Gretel met her
PRINCE|He kisses the sleeping girl|Charming fellow
APPLE|Snow White took a poisoned bite|Fruit from the wicked queen
MIRROR|Who is the fairest of them all?|It hangs on the wall
BEANSTALK|Jack climbed it|It grew from magic seeds
BEAR|One of three with a bowl|Goldilocks slept in his bed
SLIPPER|It only fitted one girl|Glass shoe
SPELL|Abracadabra|What a witch casts
PINOCCHIO|His nose grew when he lied|Wooden boy
STRAW|The first little pig used it|Rumpelstiltskin spun it into gold
FOREST|Red Riding Hood walked through it|Place full of trees
WISH|Aladdin had three|Make one when you blow out the candles
PIG|He built with bricks|One of three little builders
GENIE|He lives in a lamp|Rub, and he appears`,
};
const PACKS = Object.entries(THEMES).map(([title, t]) => ({
  id: title.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, ""), title,
  entries: t.split("\n").map((l) => { const [word, clue, hint] = l.split("|"); return { word, clue, hint }; }),
}));
// Which themes come first in each season.
const SEASONAL = { christmas: ["christmas-time", "winter-warmers"], winter: ["winter-warmers"], spring: ["spring-and-easter", "in-the-garden"], summer: ["at-the-seaside", "on-holiday"], autumn: ["harvest-and-halloween"] };
