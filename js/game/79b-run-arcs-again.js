/* Tales of Tsaragor — js/game/79b-run-arcs-again.js
   The elites' run stories, told again (2026-12-27). Loads after 79-run-arcs.js.

   The night starts over, so an elite you've ridden with before has their story to tell again. Nobody but
   you and the Keeper remembers, but something always shows through. The first run with an elite tells the
   stories in 79; the next run tells these, and after that the two take turns.
   Same shape as 79: { I, II, III } with [your captain's mood, lines]. */
(function () {
  window.TS_ARC_AGAIN = {
    garran_vale: {
      I: ["wary", [["me", "Somebody paid me the exact toll today. Into my hand, to the copper, before I'd named the price."], ["narrator", "It was you. You'd had it ready since the bend in the road."]]],
      II: ["grim", [["me", "There's a field I keep thinking about. A ditch and a fence. I've never set foot in it, and I could pace it out for you."]]],
      III: ["warm", [["me", "I've written to Mara. One line. It took me four evenings."], ["narrator", "He won't tell you what it says. He paid the rider in copper, exactly, and then he ran after him and gave him one more."]]],
    },
    ts_elite_maela: {
      I: ["laugh", [["me", "You stepped over my wire. Nobody steps over my wire! You didn't even look down!"], ["narrator", "So she laid another one, and you stepped over that one too. I don't think she's been this happy in years."]]],
      II: ["wary", [["me", "I dreamt about foxes. Little crooked ones, all over the inside of a door. Somebody used to draw me foxes, and I'd managed to forget it."]]],
      III: ["grim", [["me", "I let one through today without paying. A lad with a crooked tooth. I'd said no charge before I'd had a proper look at him, and it wasn't him."], ["me", "He got through, though. So that's somebody's brother."]]],
    },
    ts_elite_orric: {
      I: ["warm", [["me", "I had that gate open before you'd knocked. I thought you had knocked. Twice. I heard it."]]],
      II: ["wary", [["me", "The hand's warm today. It's never warm. My mother used to say that iron only gets warm when somebody's holding it."]]],
      III: ["grim", [["me", "I slept with the door open, for the first time since the war. I got up every hour to look, and it was open every time, and nobody had come in, and I was nearly sorry."]]],
    },
    ts_elite_rusk: {
      I: ["laugh", [["me", "I told the new lads how I lost my wages, and they did all the voices with me. Every one of them. Who's been telling it?"]]],
      II: ["grim", [["me", "I woke up saying names. I got to thirty-nine. I've been sitting here since the middle of the night with my mouth open."]]],
      III: ["warm", [["me", "Dunstan. That's the fortieth. He never shut up, so I kept thinking I could still hear him, and that's why I never missed him."], ["narrator", "He told everybody. He went from fire to fire and told them, and they all said, Dunstan, very seriously, as if he'd just walked in."]]],
    },
    ts_elite_hessa: {
      I: ["warm", [["me", "Black brought you a button. She only brings buttons to people she's known for years."], ["narrator", "You've had it in your pocket ever since. It doesn't belong to any coat you've ever owned."]]],
      II: ["wary", [["me", "They won't fly ahead today. I told them to, and they looked at me as if I'd asked them to go and read something they'd already read."]]],
      III: ["laugh", [["me", "Grey's laid an egg in your helmet. In autumn. I wouldn't put it on for a while."]]],
    },
    ts_elite_bram: {
      I: ["laugh", [["me", "I'd worked out the quickest way off that field before it started, as one does. And when it came to it I was standing in the middle. I'd like to know who moved the exits."]]],
      II: ["grim", [["me", "I dreamt I was hanging by the road and somebody was cutting me down, and he was crying. I got a good look at him. I had both the faces."]]],
      III: ["warm", [["me", "I've unpacked. Don't look at it like that, it's one shirt. It's on a nail."]]],
    },
    ts_elite_ysolda: {
      I: ["laugh", [["me", "I packed for a week and we had enough. Exactly enough. I've never once in my life had exactly enough, and I've been through every sack looking for the mistake."]]],
      II: ["grim", [["me", "There's a knot I won't tie any more. It's a good knot. I've used it on crates for twenty years, and today my hands got halfway and stopped."]]],
      III: ["warm", [["me", "I put out one bowl too many tonight, and somebody came in out of the rain and ate from it. I've decided that I meant to."]]],
    },
    ts_elite_corven: {
      I: ["grim", [["me", "I've been writing out the rules for the new ones. There were twelve when I joined the Marshals. I've got to nine, and I can't think what the others were for."]]],
      II: ["wary", [["me", "I tied a knot this morning to hang the kettle on, and then I had to go and stand outside for a bit."]]],
      III: ["warm", [["me", "A boy fell asleep on watch. I sat down next to him and I took the watch. He doesn't know, and if you tell him I'll have to do something about it."]]],
    },
    sereth_cinder: {
      I: ["wary", [["me", "The last one looked up at me and said, oh, you again. I'd never seen him before. He said it quite kindly."]]],
      II: ["grim", [["me", "I went to light the fire tonight, and my hand stopped as if there was a door in front of it. And they were singing, on the other side."]]],
      III: ["warm", [["me", "I asked the cook if somebody else could light it from now on. Of course, he said, and that was all he said. I'd got a whole speech ready."]]],
    },
    ts_elite_dorran: {
      I: ["warm", [["me", "Somebody's put a chair by my place at the fire. Nobody's said anything about it. It's facing the right way."]]],
      II: ["grim", [["me", "I knew all forty of them by their cough. You learn it in the dark, in a square. I heard one of them last night behind the wagons, and I went to look, and it was one of yours. He's got a cold."]]],
      III: ["warm", [["me", "I leaned today. Against the wagon, for about as long as it takes to say so."], ["narrator", "I've written it down. He asked me to, and then he asked me to cross it out, and I've done neither very well."]]],
    },
    ts_elite_kestrel: {
      I: ["laugh", [["me", "Three hundred steps to a safe distance. I always count them. I got to two hundred and I was already lying down, and up it went. My feet knew something, and they didn't tell me!"]]],
      II: ["grim", [["me", "Is anybody in there? I ask it every time now, before I light one. I've asked barrels. Today I asked a bridge."]]],
      III: ["warm", [["me", "There was a bird's nest in the powder shed, so we did the whole wall with shovels. It took all night, and nobody's speaking to me."], ["narrator", "Somebody had carried the nest out in the end, very carefully, and set it on a fence post. It had a guard on it until morning."]]],
    },
    ts_elite_mirelle: {
      I: ["warm", [["me", "I looked back today to see who was following me. I never used to look. You were all still there, and I counted twice."]]],
      II: ["grim", [["me", "An old man saluted the pole today. There's nothing on it. He took his hat off and stood by the road in the rain until we were out of sight."]]],
      III: ["warm", [["me", "I let the young one carry it for a mile. He held it much too high, and he'll ache for a week, and you couldn't have got it off him with an axe."]]],
    },
    ts_elite_varric: {
      I: ["wary", [["narrator", "Rimefang walked round the whole camp and lay down in the one place where the wind would wake him. Then he got up again and lay down in yours."]]],
      II: ["grim", [["narrator", "There was a trap on the path this morning, a good one, leaves and all. He went round it without slowing down, and then he came back and stood next to it until the last of your people was past."]]],
      III: ["warm", [["narrator", "He sleeps with one ear up, and he always has. Tonight it came down, slowly, like a flag, and nobody dared to put a log on the fire."]]],
    },
    ts_elite_tamsin: {
      I: ["laugh", [["me", "I've entered you under assets. It isn't a compliment, it's a column. …It's a short column."]]],
      II: ["wary", [["me", "I knew what was in the purse before I'd opened it, to the copper. I counted it anyway. I've never been so annoyed to be right."]]],
      III: ["warm", [["me", "I paid for a stranger's bread today, and then I sat over the book for an hour with a wet pen, because there isn't a column for it."]]],
    },
    ts_elite_halvek: {
      I: ["warm", [["narrator", "Somebody's tied a ribbon on the bear. Nobody will admit to it, and Grond's been walking very carefully all day so that it doesn't come off."]]],
      II: ["grim", [["narrator", "A smith was hammering by the road today, and Grond stood up, all the way up, and the smith dropped everything and ran. Abram says that he isn't angry when he does that. I'd rather he were angry."]]],
      III: ["warm", [["narrator", "He put his head on your knee tonight. It weighs about as much as a door. By midnight you couldn't feel your leg, and you didn't move it."]]],
    },
    ts_elite_edris: {
      I: ["wary", [["me", "Page forty. 'Never lift a pike for a wagon you haven't looked into.' I wrote that in the margin myself. I must have been very young, the writing's full of hope."]]],
      II: ["grim", [["me", "Somebody asked me for my papers today, for a joke. I had them out before I'd thought about it, and I was standing to attention."]]],
      III: ["laugh", [["me", "The chair won. I've had the whole of supper to think about it, and the damned thing's right. The left flank should sit."]]],
    },
    veska_thorn: {
      I: ["wary", [["me", "I took us round that ford, and I couldn't tell you why. I went back and looked. It's under water, and it wasn't yesterday."]]],
      II: ["grim", [["me", "I've stopped taking their bronze. I told the paymaster he can pay me in eggs. He thinks I've gone mad. I've got forty eggs."]]],
      III: ["warm", [["me", "I met a runaway on the road, and I walked with her for an hour, and we talked about shoes. Then I told her which way I'd be looking tomorrow."]]],
    },
    ts_elite_motherwax: {
      I: ["warm", [["me", "Shh. That one's for you, dear. No, nobody's taken anything. I only wanted to know what you'd smell like."]]],
      II: ["grim", [["me", "The cart's heavier tonight, and I've not put anything in it. They do that sometimes. They lean."]]],
      III: ["warm", [["me", "I blew them all out tonight, every one, and I sat in the dark with them. Shh. You'd think they'd mind. They were ever so cheerful."]]],
    },
    ts_elite_othren: {
      I: ["wary", [["me", "You've an old scar there, under the ribs. Lovely work. Small stitches. I'd like to know who did it, because I tie off exactly like that."]]],
      II: ["grim", [["me", "A man thanked me today, and I looked down to see what I'd added to him."]]],
      III: ["warm", [["me", "I lost my needle, and I didn't go and look for it until the morning. Have you any idea how long a night is with nothing in your hands?"]]],
    },
    ts_elite_sistervale: {
      I: ["warm", [["narrator", "Sister Vale's been teaching the company to say good night with their hands. Half of them are saying something quite different. She hasn't told them."]]],
      II: ["grim", [["narrator", "She got up at four, the way they do in a cloister, and stood in the wet grass with her mouth open. There was nobody to sing with. She stood there for the whole of the service."]]],
      III: ["laugh", [["narrator", "She wrote something on her slate tonight and held it up for the whole camp to see, and they cheered until the dogs joined in. It said: YOUR SOUP IS BURNING."]]],
    },
    ts_elite_pale: {
      I: ["wary", [["me", "I asked him if he was comfortable. He said no, and I moved the pillow. I've been wondering all evening what I'd have done with a yes."]]],
      II: ["grim", [["me", "One of them forgave me today, and I hadn't asked him to. It's very bad manners to forgive a man who hasn't asked. I haven't been able to eat."]]],
      III: ["warm", [["me", "I've left a page blank. On purpose, I mean. It's surprisingly difficult. One's hand keeps making suggestions."]]],
    },
    ts_elite_rhett: {
      I: ["laugh", [["me", "I sat up, and there you were, already holding out the thread. Black. I like black. I've never told you that."]]],
      II: ["wary", [["me", "I couldn't think of my mother's name this morning, so I made one up. I've grown quite fond of her since breakfast."]]],
      III: ["warm", [["me", "Do you know what I miss? Being late. You can't be late for anything when you're me. Be a friend and shout at me tomorrow."], ["narrator", "You did, at dawn, across the whole camp. He came running with one boot on, and I've never seen a dead man look so pleased."]]],
    },
    ts_elite_alwen: {
      I: ["laugh", [["me", "I was going to sell you the saint's tooth, and you said no before I'd got it out of the bag. It's a very good tooth! I only carved it this morning!"]]],
      II: ["grim", [["me", "There's a ring that I don't sell. People ask. I tell them it's not for sale, and then I tell them what I'd want for it, to see if it still hurts."]]],
      III: ["warm", [["me", "An old woman asked me to bless her goat. I told her I'm no saint, and she said, well, neither is he. So I blessed him. He's looking very well."]]],
    },
    ts_elite_penitent: {
      I: ["wary", [["me", "I knelt down tonight, and there were two hollows in the ground already. They fitted."]]],
      II: ["grim", [["me", "I apologised to a man today, and he asked me what for. I said that I'd been hoping he would know."]]],
      III: ["warm", [["me", "They've given me the supper bell to ring. It's a pan. I rang it, and they all came running, and I stood there with the spoon like a man who's been handed a baby."]]],
    },
    mara_vesk: {
      I: ["warm", [["me", "You came off that field with a man under each arm. I'd come over to tell you to go back for them. I had the words ready and everything."]]],
      II: ["wary", [["me", "I've counted us in at every gate since we met, and it's always been right, and I still do it. Don't take that personally. You're not the reason. Eleven people are."]]],
      III: ["laugh", [["me", "Somebody asked me whose company this is, and I said ours. I heard myself say it. I've been in a foul temper ever since."]]],
    },
    isel_ash: {
      I: ["grim", [["me", "I sang for a man today, and I'd got as far as his name before I saw that he was still breathing. He asked me to finish it anyway."]]],
      II: ["wary", [["me", "I tried to put you in the song tonight and there was a verse there already. It's a long one. I didn't write it."]]],
      III: ["warm", [["me", "There's a boy in your company who can't sing at all, and he sings all day. I've had twenty voices in my choir, and not one of them was ever that happy."]]],
    },
    torren_grey: {
      I: ["warm", [["me", "You take the left. That's what I was going to say. You'd gone left already."]]],
      II: ["grim", [["me", "Somebody said sixty-one today. He was talking about sheep. I had to go and look at the river for a bit."]]],
      III: ["warm", [["me", "I've always felt like a visitor. Everywhere. As if I ought to be getting my coat. It's gone off a bit lately."]]],
    },
    nara_fen: {
      I: ["warm", [["me", "They've made room for you. Look how they're lying. There's a gap in the pack exactly your size, and you haven't even sat down yet."]]],
      II: ["grim", [["me", "The old she-wolf's been standing at the edge of the trees since dusk with her ears up. I asked her who she's waiting for, and she looked at me as if I ought to know."]]],
      III: ["warm", [["me", "I ate first tonight. They wouldn't start until I did. I've never been so ashamed, or so full."]]],
    },
    ts_brakkus: {
      I: ["warm", [["me", "I brought you water, and you drank it, and you said that it wasn't from the good barrel. Nobody knows about the good barrel. Nobody alive."]]],
      II: ["grim", [["me", "I couldn't count past forty when I was a boy. I've learned it since. Last night I got to three hundred, out loud, and then I didn't know what to do next."]]],
      III: ["warm", [["me", "There was a lad with buckets in the last village, and I carried them up the hill for him. He told me I was doing it wrong. He was right, too. I'd forgotten how you hold the yoke."]]],
    },
  };
})();
/* ── end ts-run-arcs-again ── */
