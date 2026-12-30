// Was Erkundungsdrohne und Rover entdecken können, dazu alle gesprochenen Sätze rund um Drohnen und Rover.
import { TEXTE } from './daten.js';

// Punkte für die Erkundungsdrohne: [Name, u, v, Text]. u und v sind Stellen auf der Planetenkarte (0 bis 1, v von oben nach unten).
export const PUNKTE = {
  sonne: [['Sonnenfleck', .50, .42, 'Das ist ein Sonnenfleck. Er sieht dunkel aus, weil er etwas kühler ist als alles um ihn herum.'], ['Gasbogen', .66, .56, 'Hier steigen riesige Bögen aus heißem Gas auf. Unter manche würde die ganze Erde passen.'], ['Brodelnde Oberfläche', .36, .60, 'Die Sonne brodelt wie kochendes Wasser. Jede Blase ist so groß wie ein ganzes Land.']],
  merkur: [['Caloris-Becken', .973, .33, 'Dieses riesige Becken heißt Caloris. Hier ist vor langer Zeit ein gewaltiger Brocken eingeschlagen.'], ['Eis am Nordpol', .90, .07, 'In tiefen Kratern am Pol wird es nie hell. Dort gibt es sogar Eis, obwohl die Sonne so nah ist.'], ['Lange Klippen', .83, .56, 'Der Merkur ist beim Abkühlen geschrumpft. Dabei bekam er Falten und Klippen, wie ein alter Apfel.']],
  venus: [['Vulkane', .50, .45, 'Unter den Wolken stehen Tausende Vulkane. Einige davon sind vielleicht heute noch aktiv.'], ['Langer Tag', .64, .58, 'Die Venus dreht sich so langsam, dass ein Tag dort länger dauert als ein ganzes Venusjahr.'], ['Wolkenwind', .37, .34, 'Oben in den Wolken rast der Wind. Er braucht nur vier Tage, um den ganzen Planeten zu umrunden.']],
  erde: [['Sahara', .52, .36, 'Das ist die Sahara, die größte heiße Wüste der Erde. Sie ist fast so groß wie Europa.'], ['Regenwald am Amazonas', .325, .52, 'Hier wächst der Regenwald am Amazonas. Dort leben so viele Tierarten wie kaum irgendwo sonst.'], ['Antarktis', .44, .89, 'Das weiße Land am Südpol ist die Antarktis. An vielen Stellen ist das Eis mehr als zwei Kilometer dick.']],
  mond: [['Erste Mondlandung', .565, .496, 'Hier sind zum ersten Mal Menschen auf dem Mond gelandet. Das war im Jahr 1969.'], ['Krater Tycho', .468, .74, 'Das ist der Krater Tycho. Die hellen Streifen sind Gestein, das beim Einschlag weit weggeschleudert wurde.'], ['Dunkles Meer', .36, .40, 'Die dunklen Flecken heißen Meere, aber dort gibt es kein Wasser. Es ist alte Lava, die fest geworden ist.']],
  mars: [['Olympus Mons', .128, .395, 'Das ist der Vulkan Olympus Mons. Er ist so breit, dass er fast ganz Deutschland bedecken würde.'], ['Große Schlucht', .288, .552, 'Diese Schlucht ist riesig. Sie würde quer durch ganz Europa reichen.'], ['Weiße Polkappe', .23, .05, 'Auch der Mars hat weiße Pole. Sie bestehen aus gefrorenem Wasser und aus Trockeneis.']],
  asteroiden: [['Metall', .50, .45, 'Manche Asteroiden bestehen fast ganz aus Metall, vor allem aus Eisen und Nickel.'], ['Krumme Form', .68, .56, 'Die meisten Asteroiden sind krumm wie Kartoffeln. Nur sehr große Himmelskörper werden rund.'], ['Kleiner Begleiter', .33, .40, 'Manche Asteroiden haben sogar einen eigenen kleinen Mond.']],
  jupiter: [['Großer Roter Fleck', .371, .605, 'Das ist der Große Rote Fleck von ganz nah. Dort weht der Wind schneller, als ein Rennwagen fahren kann.'], ['Wolkenstreifen', .50, .44, 'Jupiter dreht sich in nur zehn Stunden einmal um sich selbst. Darum sind seine Wolken zu Streifen gezogen.'], ['Blick auf Ganymed', .26, .32, 'Jupiters Mond Ganymed ist der größte Mond im Sonnensystem. Er ist sogar größer als der Merkur.']],
  saturn: [['Sechseck-Sturm', .50, .06, 'Am Nordpol des Saturn tobt ein Sturm mit sechs Ecken. Warum er so aussieht, wird noch erforscht.'], ['Riesengewitter', .62, .36, 'Auf dem Saturn gibt es gewaltige Gewitter. Ihre Blitze sind viel stärker als die auf der Erde.'], ['Blick auf Titan', .38, .40, 'Der Saturnmond Titan hat Flüsse und Seen. Darin ist aber kein Wasser, sondern flüssiges Gas.']],
  io: [['Vulkan Loki', .643, .42, 'Das ist Loki, der stärkste Vulkan auf Io. Sein Lavasee ist etwa zweihundert Kilometer breit.'], ['Vulkan Pele', .79, .605, 'Dieser Vulkan heißt Pele. Er hat einen riesigen roten Ring aus Schwefel um sich gemalt.'], ['Hohe Berge', .74, .56, 'Auf Io stehen Berge, die doppelt so hoch sind wie der höchste Berg der Erde.']],
  europa: [['Lange Risse', .43, .38, 'Diese Risse ziehen sich über Tausende Kilometer. Das Eis bricht auf, weil der Jupiter daran zieht.'], ['Zerbrochenes Eis', .24, .45, 'Hier sind Eisschollen zerbrochen, verrutscht und wieder festgefroren, wie auf einem See im Winter.'], ['Junger Krater', .25, .64, 'Das ist ein junger Krater. Auf Europa gibt es nur wenige, weil sich das Eis immer wieder erneuert.']],
  titan: [['Große Seen', .14, .10, 'Am Nordpol liegen große Seen. Der größte ist größer als ganz Deutschland.'], ['Dunkle Dünen', .30, .52, 'Die dunklen Streifen sind Dünen wie in der Wüste. Manche sind hundert Meter hoch.'], ['Helles Land', .72, .54, 'Diese helle Gegend heißt Xanadu. Sie ist fast so groß wie Australien und voller Berge.']],
  uranus: [['Dunkle Ringe', .50, .46, 'Auch der Uranus hat Ringe. Sie sind so dunkel und schmal, dass man sie kaum sieht.'], ['Langer Winter', .64, .30, 'Ein Winter dauert hier über zwanzig Jahre.'], ['Diamantregen', .36, .60, 'Tief im Innern drückt alles sehr stark zusammen. Forscher vermuten, dass es dort Diamanten regnet.']],
  neptun: [['Dunkler Sturm', .50, .60, 'Hier tobte einmal ein dunkler Sturm, fast so groß wie die Erde. Er ist verschwunden, aber es kommen immer wieder neue.'], ['Blick auf Triton', .64, .40, 'Neptuns Mond Triton kreist andersherum als die meisten Monde. Aus seinem Eis schießen Fontänen.'], ['Langes Jahr', .36, .36, 'Ein Jahr auf dem Neptun dauert so lange wie 165 Jahre auf der Erde.']],
  pluto: [['Das Herz', .49, .39, 'Das Eis in Plutos Herz bewegt sich ganz langsam, wie dicker Brei in einem Topf.'], ['Berge aus Eis', .445, .57, 'Diese Berge sind aus Wassereis. Hier ist es so kalt, dass Eis so hart ist wie Stein.'], ['Blick auf Charon', .62, .35, 'Plutos Mond Charon ist halb so breit wie Pluto selbst. Die beiden drehen sich umeinander, als würden sie tanzen.']],
  komet: [['Dunkler Kern', .50, .45, 'Der Kern eines Kometen ist dunkler als Kohle, obwohl viel Eis in ihm steckt.'], ['Weite Reise', .68, .56, 'Viele Kometen kommen von weit draußen, noch hinter dem Neptun. Dort ist es bitterkalt.'], ['Sternschnuppen', .33, .42, 'Kometen verlieren unterwegs Staub. Fliegt die Erde hindurch, sehen wir viele Sternschnuppen.']],
};
// Funde für den Rover: [Name, Aussehen, Text]. Der vierte zeigt sich erst, wenn die ersten drei untersucht sind.
export const FUNDE = {
  mars: [['Runde Kiesel', 'kiesel', 'Diese Steine sind rund geschliffen. Das macht nur fließendes Wasser. Hier war früher ein Fluss.'], ['Mars-Blaubeeren', 'kugeln', 'Diese kleinen Kugeln nennt man Mars-Blaubeeren. Sie enthalten viel Eisen und sind im Wasser entstanden.'], ['Eis im Boden', 'eis', 'Unter dem Staub liegt gefrorenes Wasser. Vielleicht können Astronauten es eines Tages trinken.'], ['Alter Rover', 'rover', 'Ein alter Rover. Auf seinen Solarzellen liegt so viel Staub, dass er keinen Strom mehr bekommt. Das ist echten Rovern auch passiert.']],
  mond: [['Glasperlen', 'perlen', 'Winzige Perlen aus Glas. Sie entstanden, als ein Brocken einschlug und das Gestein schmolz.'], ['Uralter Stein', 'stein', 'Dieser Stein ist über vier Milliarden Jahre alt. Er ist älter als jeder Berg auf der Erde.'], ['Fußspuren', 'spuren', 'Fußspuren von Astronauten. Ohne Wind und Regen bleiben sie Millionen Jahre lang erhalten.'], ['Landefähre', 'faehre', 'Das ist der untere Teil einer Landefähre. So etwas haben die Astronauten auf dem Mond zurückgelassen.']],
  merkur: [['Helle Löcher', 'loecher', 'Solche hellen Löcher kennt man nur vom Merkur. Forscher rätseln noch, wie sie genau entstehen.'], ['Alte Lava', 'lava', 'Das ist feste Lava. Früher ist hier glühendes Gestein aus dem Boden geflossen.'], ['Eisenbrocken', 'eisen', 'Tief im Merkur steckt eine riesige Kugel aus Eisen. Sie füllt fast den ganzen Planeten aus.'], ['Schattengrube', 'eis', 'In dieser Grube ist es immer dunkel und eiskalt. Darum kann hier sogar Eis liegen.']],
  venus: [['Lavaplatten', 'lava', 'Der Boden besteht aus Platten. Sie sind aus Lava, die abgekühlt und zerbrochen ist.'], ['Hitzemessung', 'station', 'Das Thermometer zeigt 465 Grad. So heiß ist es, dass Blei hier schmelzen würde.'], ['Metallreif', 'eisen', 'Oben auf den Bergen der Venus glänzt es wie Schnee. Forscher vermuten, dass es ein Belag aus Metall ist.'], ['Alte Raumsonde', 'sonde', 'Eine alte Raumsonde. Echte Sonden haben auf der Venus nur etwa zwei Stunden durchgehalten, dann war es ihnen zu heiß.']],
  pluto: [['Stickstoffeis', 'eis', 'Dieses Eis ist kein gefrorenes Wasser, sondern gefrorene Luft. Sie besteht vor allem aus Stickstoff.'], ['Roter Staub', 'rotschnee', 'Dieser rote Staub entsteht, wenn Sonnenlicht sehr lange auf gefrorenes Gas scheint.'], ['Eisvulkan', 'gas', 'Manche Berge auf dem Pluto waren vielleicht Eisvulkane. Sie spuckten keine Lava, sondern matschiges Eis.'], ['Sternwarte', 'station', 'Eine kleine Messstation. Das Licht der Sonne braucht bis hierher mehr als fünf Stunden.']],
  io: [['Schwefelschnee', 'schwefel', 'Dieser gelbe Belag ist Schwefel. Er rieselt aus den Vulkanwolken herab wie Schnee.'], ['Frische Lava', 'glut', 'Diese Lava ist noch glühend heiß. Auf Io wird sie heißer als in den meisten Vulkanen der Erde.'], ['Vulkanschlot', 'gas', 'Hier steigt Gas auf. Große Vulkanwolken werden auf Io höher als dreihundert Kilometer.'], ['Strahlenmesser', 'station', 'Der Strahlenmesser schlägt aus. Rund um den Jupiter fliegen unsichtbare, gefährliche Teilchen. Echte Sonden brauchen hier einen dicken Panzer.']],
  europa: [['Rotbraune Streifen', 'rotschnee', 'Die rotbraunen Streifen sind voller Salz. Es kommt wahrscheinlich aus dem Ozean unter dem Eis.'], ['Eiszacken', 'eis', 'Dieses Eis ist minus 160 Grad kalt. Es ist so hart wie Stein.'], ['Wasserfontäne', 'gas', 'Vielleicht spritzt manchmal Wasser durch die Risse bis ins All. Forscher suchen noch nach einem Beweis.'], ['Schmelzsonde', 'sonde', 'Eine Schmelzsonde. So ein Roboter könnte sich eines Tages durch das Eis tauen und im Ozean nach Leben suchen.']],
  titan: [['Runde Eiskiesel', 'kiesel', 'Diese Kiesel sind aus Eis. Flüsse aus flüssigem Gas haben sie rund geschliffen.'], ['Dunkler Sand', 'kugeln', 'Dieser Sand ist kein Gestein. Es sind winzige Krümel, die aus dem orangen Nebel herabrieseln.'], ['Messboje am See', 'station', 'In diesem See schwappt flüssiges Erdgas. Bei uns zu Hause brennt es in manchen Heizungen.'], ['Alte Landesonde', 'sonde', 'Im Jahr 2005 ist eine echte Sonde auf dem Titan gelandet. Noch nie ist eine andere so weit draußen gelandet.']],
  asteroiden: [['Metallader', 'eisen', 'Hier steckt Metall im Fels. Aus Brocken wie diesem sind vor langer Zeit die Planeten entstanden.'], ['Loser Schutt', 'kiesel', 'Viele Asteroiden sind nur lose Haufen aus Steinen. Ihre schwache Anziehung hält sie gerade so zusammen.'], ['Frischer Einschlag', 'loecher', 'Hier ist erst vor Kurzem etwas eingeschlagen. Der Staub darunter ist noch ganz hell.'], ['Hüpfroboter', 'sonde', 'Dieser kleine Roboter kann hüpfen. Echte Hüpfroboter waren im Jahr 2018 auf einem Asteroiden unterwegs.']],
  komet: [['Uraltes Eis', 'eis', 'Dieses Eis ist älter als die Erde. Vielleicht haben Kometen einen Teil unseres Wassers gebracht.'], ['Bausteine des Lebens', 'perlen', 'In diesem Staub stecken Stoffe, aus denen auch Pflanzen, Tiere und Menschen aufgebaut sind.'], ['Gasstrahl', 'gas', 'Hier strömt Gas aus dem Boden, weil die Sonne das Eis erwärmt. Daraus wird der Schweif.'], ['Kleine Sonde', 'sonde', 'Eine kleine Sonde im Schatten eines Felsens. Ihr fehlte das Sonnenlicht, darum ging ihr der Strom aus.']],
};
export const schluessel = { sonde: (o, i) => `sp_${o}_${i + 1}`, rover: (o, i) => `rv_${o}_${i + 1}` };
// st.funde enthält die Schlüssel aller Entdeckungen. Ist ein Ort ganz erkundet, gibt es dafür einen Stern.
export const gefunden = (st, art, o) => (art === 'sonde' ? PUNKTE : FUNDE)[o]?.filter((_, i) => st.funde.includes(schluessel[art](o, i))).length || 0;
export const vollstaendig = (st, art, o) => { const l = (art === 'sonde' ? PUNKTE : FUNDE)[o]; return !!l && gefunden(st, art, o) === l.length; };
export const FUNDZAHL = [...Object.values(PUNKTE), ...Object.values(FUNDE)].reduce((a, l) => a + l.length, 0), FUNDSTERNE = Object.keys(PUNKTE).length + Object.keys(FUNDE).length;
export const fundSterne = st => Object.keys(PUNKTE).filter(o => vollstaendig(st, 'sonde', o)).length + Object.keys(FUNDE).filter(o => vollstaendig(st, 'rover', o)).length;

for (const [o, l] of Object.entries(PUNKTE)) l.forEach((p, i) => TEXTE[schluessel.sonde(o, i)] = p[3]);
for (const [o, l] of Object.entries(FUNDE)) l.forEach((p, i) => TEXTE[schluessel.rover(o, i)] = p[2]);
Object.assign(TEXTE, {
  d_tipp: 'Du bekommst Hilfe. Tippe auf Drohnen, dann fliegt deine Begleitdrohne los.',
  d_angriff: 'Angriff. Die Drohnen jagen die Gegner.',
  d_schutz: 'Schutz. Die Drohnen fangen Schüsse ab und laden den Schutzschild auf.',
  d_sammeln: 'Sammeln. Die Drohnen holen alles, was im All treibt.',
  d_kapsel: 'Deine Drohnen können auch Kapseln holen. Tippe auf Drohnen und dann auf Sammeln.',
  so_tipp: 'Möchtest du näher heran? Tippe auf Erkunden und dann auf Drohne. Sie erkundet diesen Ort für uns.',
  so_start: 'Die Erkundungsdrohne ist unterwegs. Lenke sie zu den leuchtenden Punkten.',
  so_fertig: 'Du hast hier alles erkundet. Dafür bekommst du einen Stern.',
  so_heim: 'Die Drohne kommt zurück an Bord.',
  ro_tipp: 'Tippe auf Rover. Dann setzen wir einen Roboter aus, und du kannst ihn lenken.',
  ro_start: 'Der Rover rollt los. Lenke ihn zu den hellen Lichtsäulen. Pfeil nach oben fährt vorwärts.',
  ro_da: 'Hier ist etwas. Tippe auf Untersuchen.',
  ro_vier: 'Der Rover empfängt noch ein Signal. Da muss noch etwas sein.',
  ro_fertig: 'Du hast hier alles gefunden. Dafür bekommst du einen Stern.',
  ro_bleibt: 'Der Rover bleibt hier und forscht weiter. Wenn du wiederkommst, steht er noch da.',
  ro_wieder: 'Dein Rover steht noch hier. Tippe auf Rover, um ihn weiter zu lenken.',
  ro_krallen: 'Hier ist alles federleicht. Der Rover krallt sich am Boden fest, damit er nicht davonschwebt.',
  ro_weit: 'So weit draußen verlieren wir das Funksignal. Dreh um.',
  ro_teufel: 'Ein Staubteufel! So ein Wirbel hat einem echten Rover schon einmal den Staub von den Solarzellen gepustet.',
  m11_1: 'Drei Wetterstationen kreisen über der Venus. Die Zirr greifen sie von allen Seiten an. Schicke deine Drohnen los und beschütze die Stationen.',
  m11_2: 'Jetzt kommen sie von zwei Seiten. Teilt euch auf.',
  m11_3: 'Wir haben zu viele Stationen verloren. Wir versuchen es noch einmal.',
  m11_4: 'Ein Brutschiff. Das ist die letzte Welle. Haltet zusammen.',
  m11_ok: 'Die Stationen sind sicher. Du und deine Drohnen seid ein starkes Team.',
  m12_1: 'Neun Datenkapseln treiben beim Merkur. Sammle sie ein. Aber Vorsicht, die Sonne ist heute sehr unruhig.',
  m12_2: 'Ein Sonnensturm kommt. Versteck dich im Schatten eines großen Felsens.',
  m12_3: 'Der Sturm ist vorbei. Sammle weiter.',
  m12_ok: 'Alle Daten sind gerettet. Echte Sonnenstürme können auch Satelliten bei der Erde stören.',
  m13_1: 'Die Wetterstation auf dem Mars ist kaputt, und ein Sandsturm zieht auf. Suche mit dem Rover drei Ersatzteile.',
  m13_2: 'Das war das letzte Teil. Bring jetzt alles zur Wetterstation.',
  m13_3: 'Der Sandsturm ist gleich da. Beeil dich.',
  m13_ok: 'Die Station sendet wieder. Auf dem echten Mars hüllen Sandstürme manchmal den ganzen Planeten ein.',
});
