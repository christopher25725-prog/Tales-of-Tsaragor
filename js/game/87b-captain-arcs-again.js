/* Tales of Tsaragor — js/game/87b-captain-arcs-again.js
   The captains' run stories, told again (2026-12-27). Loads after 87-captain-arcs.js.

   The first run with a captain tells the story in 87. The next run tells the first set here, the one after
   that the second set, and then it goes round. The night starts over for them, not for you, so in the first
   set something always shows through, and in the second set they tell you things they'd kept to themselves. */
(function () {
  const cap = (...t) => t.map((x) => (typeof x === "string" ? ["captain", x] : ["narrator", x.n]));
  const n = (t) => ({ n: t });
  window.TS_CAPARC_AGAIN = {
    "0.0": [
      {
        I: cap("I wrote your name in the book tonight, and I'd got all the way to the end of it before I noticed that you've never told me how it's spelled.", n("Edric looked at the page for a while. Then he blew on the ink and said that was the house for you, it knows its own.")),
        II: cap("There was a letter from the old house, with my brother's name under it. And there was a blot on the second line, and I'd put my thumb on it before I unfolded the thing.", "It's the same hand. It's the same blot. I don't know what I mean by the same."),
        III: cap("I'm keeping the letter. Osmund wrote a terrible hand, and this is a terrible hand, and I've decided to be glad about it until somebody tells me I'm wrong.", n("He read it out at breakfast, badly, the way his brother would have read it. The whole company laughed, and he let them.")),
      },
      {
        I: cap("I told you once that I know every one of their mothers. Forty of them. I couldn't sleep, so I counted, and I got to forty-one. Either one of you has two, or I've started counting you."),
        II: cap("I dreamt that the house was full. Everybody who ever served, all the way back to my grandfather's barn, and they'd kept a chair free.", "It wasn't for me. It had your cup in front of it."),
        III: cap("If I don't come home from this one, the book goes to you. Don't be clever with it. Names and dates, and two lines under the dead.", n("He means it. He showed you where he keeps the pen.")),
      },
    ],
    "0.1": [
      {
        I: cap("I signed a lad on the way here and told him two silver, and he said, you gave me three last time. Cheeky sod. I'd never seen him before in my life.", n("She paid him the three. She's been frowning at her purse ever since.")),
        II: cap("There was a boy in the last town, fourteen if he was a day, with his hand already out for the pen. I told him the book was full.", "It wasn't full, dearie. I looked at him and I could see him lying down."),
        III: cap("I've been sending them home. The young ones. I tell them that they've got bad feet.", n("There are eleven boys in Riverside tonight who believe they've got bad feet. It's the kindest lie anybody's told on that road in years.")),
      },
      {
        I: cap("Do you know what they ask me before they sign? It's never the pay. They ask what the food's like. I always say it's good.", "So I've been standing over the pot, haven't I. All week. With a spoon."),
        II: cap("One of mine came up to me after the fight and thanked me for signing him. Thanked me! I went and sat behind a wagon until it passed."),
        III: cap("When this is over I'm going to open an inn. Somewhere they walk in by themselves, and they can leave when they like.", n("I told her that it's harder than it looks. She asked me what the hours were like, and I'm afraid I laughed.")),
      },
    ],
    "0.2": [
      {
        I: cap("Better. You turned on the second count and not the third. I never taught you that. Who taught you that?", n("He went down the whole line and asked them one by one. Nobody could tell him. They all thought that he had.")),
        II: cap("I called that flank before he moved. Out loud, this time. I heard myself do it.", "It's an odd thing to be listened to after all these years. My hands were shaking. Leave that out of the report."),
        III: cap("I slept last night. Right through, and no drill in it. I woke up and it was light, and I thought I'd died.", n("The company had been up for an hour. They were drilling by themselves, very quietly, so as not to wake him.")),
      },
      {
        I: cap("I had a student who kept his spacing perfect, even when he ran. I look for him in every line I drill. I couldn't tell you whether I'm hoping to see him."),
        II: cap("Ask me what a rout sounds like. It's quiet. Everybody thinks that it's the shouting, but the shouting comes before. A rout's only feet.", "I listened for it today, and all I could hear was you lot swearing. Lovely."),
        III: cap("One command that doesn't end in a rout. That's all I ever asked for. I've had it for weeks now, and I don't know what to ask for next."),
      },
    ],
    "1.0": [
      {
        I: cap("I started the hymn for the dead today, and the company came in on the second verse. I haven't taught them the second verse.", n("Some of them looked as surprised as she did. One of them was crying, and he couldn't have told you why.")),
        II: cap("My teacher used to say that a hymn is a road, and you walk it until your feet know the way. My feet know this one. I've walked it more often than I've had days to walk it in."),
        III: cap("I sang to the silence tonight, instead of over it. I wanted to see. It didn't sing back, but I'd swear to you that it leaned in."),
      },
      {
        I: cap("People think that I love the blood. I was a weaver's girl, and I used to faint at a cut thumb. You get used to it, and then one day it frightens you how used to it you are."),
        II: cap("The Crimson One was quiet all through that fight, and I had to keep the rhythm by myself. It turns out that I can."),
        III: cap("I've washed my hands. Look. I'd forgotten what colour they are.", n("She held them up to the fire and turned them over, as if somebody had just given them to her.")),
      },
    ],
    "1.1": [
      {
        I: cap("I picked my spot before the fight. Front rank, left side, there's always an arrow there. And I stood in it the whole time with the feeling that I was in somebody's way.", n("The arrow came down a hand's width to the right of him. He'd stepped aside for it, and he couldn't tell you when.")),
        II: cap("I know what it looks like when I die. I've seen it. It's raining, and somebody's got hold of my sleeve and keeps telling me to stay awake.", "I'd like to know whose hand that is. I've been looking at everybody's hands."),
        III: cap("It's yours. The hand. I saw it today when you pulled me up.", "So I'm not going to do it in front of you, if I can help it. You didn't look as if you enjoyed it."),
      },
      {
        I: cap("I gave my boots away. The lad next to me had none, and it seemed wrong to be buried in a good pair. And then nobody buried me.", n("He marched barefoot as far as the next town. In the morning there was a pair outside his tent, and nobody's owned up to it.")),
        II: cap("I asked them today what they'd do with one more year. All of them, one by one. They said, sleep. They said, my sister's wedding. One of them said, a plum tree, and he'd thought about where to put it.", "Nobody asked me. I was so relieved that nobody asked me."),
        III: cap("I've started saving. Three silver so far. I've never had a reason to keep money, and I don't quite know what one does with it. Is there somebody you ask?"),
      },
    ],
    "1.2": [
      {
        I: cap("I'd only just opened my mouth, and a man at the back said the last line. The last line of my sermon! I hadn't even cleared my throat!", n("She's changed the ending since. She says it won't happen to her twice. I didn't say anything.")),
        II: cap("I worked it out, and I've been talking for every hour that I've been awake since I was two. My mother worked it out as well. She moved to the coast.", "That was a joke. It's better with a crowd."),
        III: cap("I left a hole in the sermon today. Right in the middle. I stood there with my mouth open and said nothing at all, and you could hear the rain, and some of them cried.", "Nobody's ever cried at me before. They usually throw cabbages. I'm never doing it again. I might do it on Sundays."),
      },
      {
        I: cap("Do you know what rot smells of when it's finished? Nothing. It smells of earth. I always leave that part out. They'd stop being frightened, and they'd all go home."),
        II: cap("I sat with one of their dying, and he asked me to stop talking. So I held his hand and I stopped. It's the longest thing I've ever done."),
        III: cap("My voice was gone this morning, all of it. I opened my mouth and there was only air, and I thought: so this is what he hears.", n("It came back by noon. She didn't use it until the evening.")),
      },
    ],
    "2.0": [
      {
        I: cap("I opened a page for you, and I'd written down what we owe you before I'd thought about it. It's a great deal. I don't know where I got the number from.", n("She's gone over it four times. She says it's right. She only wishes she knew what it was for.")),
        II: cap("I knew the nicks in that blade before he'd drawn it. Three by the hilt and one near the point. I'd never seen it before today, and I could have drawn it for you."),
        III: cap("I paid a man today. A living one. He held out his hand and I put the coin in it, and he said thanks and walked off.", "That's all it is. I'd forgotten. I've been doing the hard half of it for so long."),
      },
      {
        I: cap("Two hundred and twelve, and I can give you any one of them. Go on, say a number.", n("You said seventy-three. She told you about a boy from the mills who whistled through a broken tooth, and it took her an hour. You'll be more careful with your numbers.")),
        II: cap("There's a smudge on the last page of the paybook. I always thought that it was rain. It's a thumb. Somebody was going to write something there, and then he didn't."),
        III: cap("Somebody will have to carry the book after me, and I won't have it be somebody tidy. I want somebody who gets the pages wet."),
      },
    ],
    "2.1": [
      {
        I: cap("There is a step on the left that I can only do if nobody is standing there. I did it today, and you had already moved.", "We have not practised this. I would remember. I remember everybody who has ever been in my way."),
        II: cap("I knew what the letter said before I had broken the seal. Forgiven, come home. I had even worked out how I would say no.", n("He opened it all the same, and read it twice, and he looked a little disappointed to have been right.")),
        III: cap("In Basharra you never sit with your back to a friend. It says that you do not fear him, and that is an insult.", "I have had my back to you all evening. I hope that you noticed."),
      },
      {
        I: cap("The sand is cold at night. Did you know that? Everybody up here thinks that it must be warm. I have not been warm since I was nine.", n("Somebody moved over at the fire. He pretended for quite a long time not to have seen it, and then he sat down.")),
        II: cap("My master used to say that a sword has one edge for the enemy and one for yourself. I thought that it was only a saying. Today I cut my own hand."),
        III: cap("I have been teaching the boy with the bad knee the first form. He is terrible. He will always be terrible. He grinned at me the whole time.", "I had never taught anybody anything. I think that I would like to do it again."),
      },
    ],
    "2.2": [
      {
        I: cap("I've died here. In that ditch, by the willow, face down. It wasn't much of a do. I'd know it anywhere.", n("He'd never been on this road before tonight. He took his hat off to the ditch, all the same.")),
        II: cap("It feels as if somebody keeps putting me back. You go under, and then there's a hand in your collar, like you'd pick up a cat.", "I'd like to meet him. I'd like to ask him if his arm's tired.", n("It is, as it happens.")),
        III: cap("I've bought a coat. A good one. It's the first time in years that I've spent money on something I mean to keep."),
      },
      {
        I: cap("Do you know the worst of it, not dying? You have to keep thinking of things to say to people."),
        II: cap("A lad came off the wall today and I got underneath him. He landed on me like a sack of turnips. Broke my back, I think. It's fine now.", "He keeps coming over to apologise. Would somebody tell him to stop."),
        III: cap("Seventy-one years, and I've been to more funerals than anybody alive, and they've never once asked me to speak.", "If it comes to it, you can ask me. I'd say something decent about you. I've been making notes."),
      },
    ],
    "3.0": [
      {
        I: cap("One of the young wolves came straight up to me this morning and put her head in my lap. A new one. They never do that before you've fed them.", n("Tova sat there until noon. She said that her legs had gone to sleep. The wolf hadn't.")),
        II: cap("I knew there'd be a collar on that hook. I had my hand out for it before we were through the door."),
        III: cap("I howled tonight. Properly, from the stomach, the way you should. And a long way off somebody answered.", n("She stayed by the fence until the fire was out. She says that it was nobody she knew. She said it three times.")),
      },
      {
        I: cap("You warm the goat's milk first, against your own skin. You don't get much sleep, and you get bitten. I've never been so happy in my life, and it was all about a wolf."),
        II: cap("People say that a beast can't lie. Rubbish. I had a hound who limped for two years because he'd found out that it got him bacon.", "I don't know why that one makes me want to cry. He was a dreadful dog."),
        III: cap("If I find her and she doesn't know me, then I'll know what to do. It's if she does know me. That's what I lie awake about."),
      },
    ],
    "3.1": [
      {
        I: cap("Show me that arm. The left one, where it was broken.", "It wasn't broken? No. No, I can see that it wasn't. I'd have sworn that I'd set it."),
        II: cap("Grond won't go near the river, and he's never been in that river in his life. He stood on the bank and shook, and I had to sing him across.", n("It was an old song about a miller's wife. The bear hummed along, if you can call that humming. I don't know where he'd learned it.")),
        III: cap("I talk to my apprentices while I work. Hold that, I say. Pass me the thread. It's only a habit, they've been gone for years. And somebody holds it, and somebody passes me the thread.", "It's your lot. They've been doing it for days, and nobody's said a word about it."),
      },
      {
        I: cap("Fifty years, and I'll tell you the whole of the trade for nothing. Warm hands, and don't lie to them. It works on people too. They mind it more."),
        II: cap("I lost one today. A horse. I'd known her for an hour. I'm going to go and sit with the others now, because they know, and nobody ever tells them anything."),
        III: cap("Grond brought me a fish. It was mostly the head. I ate it in front of him, all of it, and I made the right noises.", "You don't turn down a thing like that. I'll be ill until Thursday."),
      },
    ],
    "3.2": [
      {
        I: cap("The stream said your name today, and then it said mine, and then it said them both again the other way round. I think that it was practising."),
        II: cap("The water told me to turn back. I said, you always say that. And it said: yes. I always do.", n("She was very quiet after that. The stream wasn't.")),
        III: cap("I asked the river how often we've walked beside it. Rivers can't count, they aren't made for it. It said: the stones are rounder."),
      },
      {
        I: cap("They itch when the weather's changing. The antlers. And when somebody's lying. It's been raining for three days, so I haven't the faintest idea about any of you."),
        II: cap("There's a well in that village that nobody drinks from. I put my ear to it. There's somebody down there humming, and he's very nearly got the tune."),
        III: cap("I had another name before this one, and the water kept it for me. It gave it back tonight. I looked at it for a while, and then I put it back in.", n("You asked her what it was, and she told you. You're not to tell anybody, and that includes me.")),
      },
    ],
  };
})();
/* ── end ts-captain-arcs-again ── */
