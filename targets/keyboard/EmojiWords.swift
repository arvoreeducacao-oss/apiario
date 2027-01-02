enum EmojiWords {
  static let all = """
    😀 rosto risonho engracado feliz lol rindo risada riso sorridente
    😃 rosto risonho olhos bem abertos aberto boca feliz arregalados risada sorrindo aberta sorridente sorriso
    😄 rosto risonho olhos sorridentes aberta boca engracado feliz haha lol risada riso sorridente sorriso
    😁 rosto contente olhos sorridentes feliz olho sorrindo rindo sorridente sorriso aberto
    😆 rosto risonho olhos semicerrados gargalhada gargalhando hahaha kkk fechados rir sorriso estilo xd
    😅 rosto risonho gota suor estressada estressado nervoso rindo sorriso frio mas suando
    🤣 rolando chao rir choro engracada feliz gargalhada haha kkk lagrimas rindo risada
    😂 rosto chorando rir alegria engracada engracado gargalhada hahaha kkk lagrimas
    🙂 rosto levemente sorridente feliz sorrindo sorriso leve
    🙃 rosto cabeca baixo invertido
    🫠 rosto derretendo calor derreter desaparecer dissolver envergonhada haha quente sarcasmo sarcastica vergonha
    😉 rosto olho piscando flerte piscada
    😊 rosto sorridente olhos sorridentes alegre encabulada envergonhada feliz fofo ruborizar satisfeita sim sorriso vergonha
    😇 rosto sorridente aureola anjinho anjo inocente sorriso
    🥰 rosto sorridente 3 coracoes amando amei amo apaixonada coracao crush paixao romance te
    😍 rosto sorridente olhos coracao amor apaixonado olhar paixao romance
    🤩 rosto olhar maravilhado estrela gargalhando olhos super animada animado feliz superanimada superanimado superfeliz
    😘 rosto mandando beijo flerte jogando beijos
    😗 rosto beijando beijo
    ☺️ rosto sorridente corada corado relaxado sorrindo nao preenchido sorriso
    😚 rosto beijando olhos fechados beijinho mandando beijo
    😙 rosto beijando olhos sorridentes beijar sorrir beijinho beijos flerte mandando beijo sorrindo sorriso
    🥲 rosto sorridente lagrima aliviada chorar contente emocionado felicidade feliz grata gratidao orgulhosa rir sorrir
    😋 rosto saboreando comida apetitoso gostosa delicioso gostoso nham sorriso saboroso
    😛 rosto mostrando lingua fora
    😜 rosto piscando lingua fora brincadeira piscadela mostrando provocacao
    🤪 rosto bizarro cara maluco doida doido excentrico grande louca louco olhar olho pequeno
    😝 rosto olhos semicerrados lingua fora eca horrivel fechados
    🤑 rosto cifroes avarenta caro cifrao dinheiro ganancia grana rica riqueza
    🤗 rosto abracando abraco carinho feliz maos sorrindo
    🤭 rosto mao sobre boca hehe ops risadinha risonho sorriso envergonhado vergonha
    🫢 rosto olhos abertos mao sobre boca assustada chocada descrenca choque espanto nossa omg passada quieta surpresa temor
    🫣 rosto olho espiando cativada cativado envergonhada envergonhado esconder espiadinha espiar olhar fixamente smiley timida timido vergonha
    🤫 rosto fazendo sinal silencio faca fica quieta quieto
    🤔 rosto pensativo curiosa curioso duvida hmm ideia ideias mao queixo pensando pensativa
    🫡 rosto saudando boa sorte exercito ok respeito saudacao senhor sim tropa
    🤐 rosto boca ziper fechada calada calado quieta quieto segredo
    🤨 rosto sobrancelha levantada cetica ceticismo cetico confusa confuso desconfiada desconfiado desconfianca
    😐 rosto neutro putz sem emocao comentarios reacao
    😑 rosto inexpressivo aff inespressiva inespressivo nada dizer sem comentarios expressao tanto faz
    😶 rosto sem boca calada calado quieto comentarios palavras
    🫥 rosto linha pontilhada deprimida desaparecer esconder escondido indiferenca introvertido invisivel meh tanto faz
    😶‍🌫️ rosto nas nuvens cabeca distraido nevoeiro
    😏 rosto sorriso maroto flerte maldoso malicioso suspeito
    😒 rosto aborrecido aff blase nada engracado nao achou graca esta feliz quem
    🙄 rosto olhos revirados olhando cima revirando rolando tanto faz virando
    😬 rosto expressando desagrado careta fazendo sem graca
    😮‍💨 rosto exalando alivio assobio assopro cansaco cansada choque exalar exausta fumaca suspiro triste
    🤥 rosto mentiroso mentindo mentira nariz crescendo pinocchio pinoquio
    🫨 rosto tremendo choque louco loucura meu deus panico surpresa susto terremoto vibracao vibrar
    🙂‍↔️ cabeca virando lado outro balancar balancando horizontal nao negar
    🙂‍↕️ cabeca balancando vertical confirmacao sim
    😌 rosto aliviado alivio paz zen
    😔 rosto deprimido abatido chateado desanimado pensativo pra baixo
    😪 rosto sonolento cara sono
    🤤 rosto babando babar salivando
    😴 rosto dormindo boa noite cama cansada cansado cochilo dormir soneca sono zzz
    🫩 rosto olheiras cansaco cansada cansado dorminhoco exausta exausto bolsas embaixo olhos
    😷 rosto mascara medica doente gripado resfriado
    🤒 rosto termometro cama doente febre febril
    🤕 rosto atadura cabeca acidentado doente ferimento machucado curativos
    🤢 rosto nauseado doente enjoado enjoo nausea vomito
    🤮 rosto vomitando doente nojenta nojento nojo vomito
    🤧 rosto espirrando cama doente espirro gripado resfriado
    🥵 rosto fervendo calor febre febril insolacao lingua fora ofegante quente vermelho suando suor
    🥶 rosto gelado abaixo zero azul congelando congelei frio gelido glacial
    🥴 rosto embriagado alcoolizado bebada bebado boca ondulada embriagada intoxicado olhos tortos tonta tonto
    😵 rosto atordoado acabado doente morto tontura
    😵‍💫 rosto olhos espiral caramba confuso desnorteado eita espirais hipnotizado problema putz tonto tontura uau
    🤯 cabeca explodindo chocada chocado chocante choque incrivel perplexo surpreendente surpresa surpreso
    🤠 rosto chapeu cauboi cara cowboy sertanejo vaqueiro
    🥳 rosto festivo animacao aniversario apito chapeu comemoracao comemorar feliz festa lingua sogra parabens viva
    🥸 rosto disfarcado bigode disfarce espiao incognito nariz oculos pessoa sobrancelha
    😎 rosto sorridente oculos escuros muito sol boa sorrindo sorriso to legal
    🤓 rosto nerd cdf esperto estudioso inteligencia inteligente oculos grau sabe tudo
    🧐 rosto monoculo conservador
    😕 rosto confuso indeciso nao entendi tenho certeza
    🫤 rosto boca diagonal cetico confusao decepcao desapontado duvida frustracao indiferenca inseguro meh tanto faz
    😟 rosto preocupado decepcionado
    🙁 rosto meio triste tristeza tristinho
    ☹️ rosto descontente decepcao decepcionado insatisfeito desaprovacao triste
    😮 rosto boca aberta boquiaberto empatia pasmo
    😯 rosto surpreso espantado uau
    😲 rosto espantado chocado estupefato totalmente
    😳 rosto ruborizado atordoado deslumbrado horrorizado impressionado vergonha
    🥺 rosto implorando olhar cachorrinho olhos grandes perdao favor nao pq triste
    🥹 rosto segurando lagrimas admiracao alegria chorar raiva emocao gratidao iti malia orgulho favor resistir tristeza
    😦 rosto franzido boca aberta assustado decepcionado inesperado uau
    😧 rosto angustiado sofrendo
    😨 rosto amedrontado ansiedade assustado medo preocupado
    😰 rosto ansioso gota suor boca aberta nervoso azul frio suando
    😥 rosto triste mas aliviado decepcionado nao ufa
    😢 rosto chorando choro lagrimas triste
    😭 rosto chorando aos berros alto chorar infeliz lagrimas triste
    😱 rosto gritando medo assustada assustado grito susto temeroso
    😖 rosto perplexo bravo frustrado indignado
    😣 rosto perseverante concentracao concentrado dor cabeca foco perseveranca
    😞 rosto desapontado decepcao desapontamento decepcionado triste
    😓 rosto cabisbaixo gota suor frio suando
    😩 rosto desolado aborrecido cansado cansei decepcionado exausto infeliz perdi
    😫 rosto cansado desesperado exausto
    🥱 rosto bocejando bocejo cansada cansado sono entediada entediado zzz
    😤 rosto soltando vapor pelo nariz brava bravo furiosa furioso irritada irritado fumaca triunfo vitoria
    😡 rosto furioso bravo irado vermelho zangado
    😠 rosto zangado irado
    🤬 rosto simbolos boca censurado fala mal rude xingando
    😈 rosto sorridente chifres cara diabinho diabo malicia roxa sorriso
    👿 rosto zangado chifres bravo demonio diabinho diabo
    💀 caveira conto corpo fadas morte rosto
    ☠️ caveira ossos cruzados morte pirata
    💩 coco estrume excremento fezes pilha
    🤡 rosto palhaco cara circo engracado piada
    👹 ogro assustador conto fadas demoniaco japones malvado mascara monstro oni rosto
    👺 duende japones bravo conto fadas goblin mascara monstro raiva rosto tengu zangado
    👻 fantasma assombracao assombrado buu conto fadas halloween rosto
    👽 alienigena extraterrestre ovni rosto
    👾 monstro alienigena alien t extraterrestre game invasores ovni pixelado
    🤖 rosto robo monstro robotizado
    😺 rosto gato sorrindo aberta animal boca feliz sorriso
    😸 rosto gato sorrindo olhos sorridentes rindo riso sorriso
    😹 rosto gato lagrimas alegria chorando choro engracado felicidade feliz rir risos
    😻 rosto gato sorridente olhos coracao adorei amor apaixonado paixao sorriso
    😼 rosto gato sorriso ironico
    😽 rosto gato mandando beijo beijando fechado olho
    🙀 rosto gato desolado choque meu deus oh surpresa surpreso
    😿 rosto gato chorando choro lagrima triste
    😾 rosto gato mal humorado bico bravo
    🙈 macaco nao ve nada envergonhado veja mal vi olhos tapados vergonha
    🙉 macaco nao ouve nada ouca mal ouco quero ouvir ouvidos tapados
    🙊 macaco nao fala nada animal boca tapada fale posso contar falar segredo silencio ups
    👋 mao acenando aceno ate mais esta ai flw oi ola tai tchau
    🤚 dorso mao levantado levantada tudo pare
    🖐️ mao aberta dedos separados 5 cinco palma pare
    ✋ mao levantada 5 cinco erguida high five papel pare toca aqui
    🖖 saudacao vulcana dedos jornada nas estrelas mao star trek spock startrek
    🫱 mao direita apertar aperto pegar segurar
    🫲 mao esquerda apertar pegar segurar
    🫳 mao palma baixo cair derrubar descartar pegar segurar soltar xo
    🫴 mao palma cima acenar levantar oferecer pegar segurar venha
    🫷 mao empurrando esquerda bate aqui bloquear empurrar esperar high five parar pausar recusar toca
    🫸 mao empurrando direita bate aqui bloquear empurrar esperar high five parar pausar recusar toca
    👌 sinal ok beliscar certo concordo mao otimo rude sinalizando
    🤌 dedos comprimidos beliscado coxinha gesto mao ha interrogacao italia italiana maravilha sarcastico
    🤏 mao beliscando beliscar pequena quantidade pequeno pouco pouquinho
    ✌️ mao v vitoria beleza paz sim
    🤞 dedos cruzados boa sorte mao torcendo
    🫰 mao dedo indicador polegar cruzados 3 amor army caro coracao dinheiro estalar k pop kpop
    🤟 gesto te amo amor mao
    🤘 saudacao rock chifres dedos mao metal
    🤙 sinal me liga legal ligar mao
    👈 dorso mao indicador apontando esquerda costas dedo
    👉 dorso mao indicador apontando direita apontar costas dedo
    👆 dorso mao indicador apontando cima costas dedo
    🖕 dedo meio gesto ofensivo mao
    👇 dorso mao indicador apontando baixo abaixo costas dedo apontado embaixo
    ☝️ indicador apontando cima dedo eu mao
    🫵 indicador apontando visualizador ai apontar cutucar dedo mao tu voce
    👍 polegar cima beleza concordo dedao joia mao ok sim sinal valeu
    👎 polegar baixo dedao desaprovacao desaprovado mao nao gostei ruim sinal
    ✊ punho levantado pedra erguido solidariedade
    👊 soco beleza fechado forca mao punho ta ligado
    🤛 punho esquerdo fechada mao soco
    🤜 punho direito soco
    👏 maos aplaudindo aplauso bom trabalho palmas parabens sinal
    🙌 maos cima ambas comemoracao levantando comemorar viva
    🫶 maos coracao 3 amei amo voce amor mao te
    👐 maos abertas mao sinal
    🤲 palmas unidas cima devocao juntas oracao
    🤝 aperto maos combinado cumprimento
    🙏 maos juntas gesto mao reza rezando rezar
    ✍️ escrevendo mao caneta
    💅 esmalte unha cosmeticos manicure mao unhas
    🤳 selfie camera celular foto smartphone
    💪 biceps academia contraido engracado forte musculacao musculo
    🦾 braco mecanico acessibilidade protese
    🦿 perna mecanica acessibilidade protese
    🦵 perna chute joelho membro pe dobrada
    🦶 pe calcanhar chutar chute pisao pisar tornozelo
    👂 orelha corpo escutar ouvido
    🦻 ouvido aparelho auditivo acessibilidade deficiencia auditiva surda surdo
    👃 nariz cheirar cheiro corpo odor rosto
    🧠 cerebro inteligencia inteligente
    🫀 coracao humano anatomia batimento cardiaco cardiologia centro vermelho orgao pulsacao pulso s2
    🫁 pulmoes anatomia espiracao exalacao inalacao orgao pulmao respiracao
    🦷 dente branco dentista
    🦴 osso cachorro esqueleto
    👀 olhos olhando olho rosto to
    👁️ olho parte corpo rosto
    👅 lingua corpo rosto
    👄 boca batom beijo corpo labios rosto
    🫦 mordendo labio ansioso batom beijo flertar labios medo mordida nervoso preocupacao seducao sexy vontade
    👶 bebe bebezinho gravida nenem pessoas recem nascido
    🧒 crianca filho jovem neto pequeno
    👦 menino garoto guri jovem loiro pessoas pia
    👧 menina filha garota menininha neta pessoas
    🧑 pessoa adulta adulto
    👱 pessoa cabelo louro loiro loira loura rosto
    👨 homem adulto amigo irmao marido namorado
    🧔 homem barba barbudo pessoa
    🧔‍♂️ homem barbudo barba
    🧔‍♀️ mulher barba
    👨‍🦰 homem cabelo vermelho adulto amigo irmao marido namorado
    👨‍🦱 homem cabelo cacheado adulto amigo irmao marido namorado
    👨‍🦳 homem cabelo branco adulto amigo irmao marido namorado
    👨‍🦲 homem careca adulto amigo irmao marido namorado
    👩 mulher adulta garota guria loira menina mina
    👩‍🦰 mulher cabelo vermelho adulta garota guria loira menina mina
    🧑‍🦰 pessoa cabelo vermelho adulta adulto
    👩‍🦱 mulher cabelo cacheado adulta garota guria loira menina mina
    🧑‍🦱 pessoa cabelo cacheado adulta adulto
    👩‍🦳 mulher cabelo branco adulta garota guria loira menina mina
    🧑‍🦳 pessoa cabelo branco adulta adulto
    👩‍🦲 mulher careca adulta garota guria loira menina mina
    🧑‍🦲 pessoa careca adulta adulto
    👱‍♀️ mulher cabelo loiro garota guria loira loura menina
    👱‍♂️ homem cabelo loiro louro
    🧓 idoso adulto avo sabio velho vovo
    👴 homem idoso adulto avo careca pessoas vovo
    👵 idosa adulta mulher pessoas velhinha vovo vovozinha
    🙍 franzindo sobrancelha brava bravo chateada chateado testa gesto pessoa triste
    🙍‍♂️ homem franzindo sobrancelha carrancudo chateado desconfiado gesto magoado menino
    🙍‍♀️ mulher franzindo sobrancelha carrancuda desconfiada
    🙎 pessoa fazendo bico beicinho beico careta chateada chateado emburrada emburrado gesto
    🙎‍♂️ homem fazendo bico apontando cara feia gesto homen
    🙎‍♀️ mulher fazendo bico cara feia
    🙅 pessoa fazendo gesto nao jeito nenhum mao proibido sem chance
    🙅‍♂️ homem fazendo gesto nao mao menino proibido proibir
    🙅‍♀️ mulher fazendo gesto nao mao proibido
    🙆 pessoa fazendo gesto ok exercicio mao maos cima
    🙆‍♂️ homem fazendo gesto ok cabeca exercicio mao menino nossa
    🙆‍♀️ mulher fazendo gesto ok mao
    💁 pessoa palma virada cima ajuda diva divo fala serio fofoca informacoes jogada cabelo mao sarcasmo
    💁‍♂️ homem palma virada cima ajuda fofoca garoto gorjeta guri menino sarcasmo sarcastico
    💁‍♀️ mulher palma virada cima
    🙋 pessoa levantando mao duvida eu sei feliz gesto levantar
    🙋‍♂️ homem levantando mao eu sei gesto menino pedir palavra pergunta voluntario
    🙋‍♀️ mulher levantando mao gesto pedir palavra
    🧏 pessoa surda acessibilidade audicao orelha surdo surdos
    🧏‍♂️ homem surdo
    🧏‍♀️ mulher surda
    🙇 pessoa fazendo reverencia arrependimento desculpa desculpe gesto meditacao perdao respeitosa
    🙇‍♂️ homem fazendo reverencia desculpas gesto pedindo respeito
    🙇‍♀️ mulher fazendo reverencia desculpas desculpe gesto meditacao meditar pedindo respeito
    🤦 pessoa decepcionada como assim decepcao decepcionado desapontamento descrenca inacreditavel meu deus nao acredito possivel dececionada
    🤦‍♂️ homem decepcionado como assim decepcao desapontamento inacreditavel meu deus nao acredito possivel
    🤦‍♀️ mulher decepcionada como assim decepcao desapontamento inacreditavel meu deus nao acredito possivel
    🤷 pessoa dando ombros dar duvida ignorancia indiferenca nao sei quem sabe la tanto faz
    🤷‍♂️ homem dando ombros dar duvida indiferenca menino nao sei quem sabe la tanto faz
    🤷‍♀️ mulher dando ombros dar duvida garota indiferenca menina nao sei quem sabe la tanto faz
    🧑‍⚕️ profissional saude cuidados enfermeira medico terapeuta
    👨‍⚕️ homem profissional saude doutor enfermeiro medico terapeuta
    👩‍⚕️ mulher profissional saude doutora enfermeira garota guria medica menina terapeuta
    🧑‍🎓 aluno estudante graduando
    👨‍🎓 estudante aluno colando grau formando graduacao homem
    👩‍🎓 aluna estudante formanda mulher
    🧑‍🏫 professora escola instrutora
    👨‍🏫 professor educador homem instrutor mestre
    👩‍🏫 professora instrutora mestra mulher
    🧑‍⚖️ juiz tribunal balanca
    👨‍⚖️ juiz balanca homem justica
    👩‍⚖️ juiza balanca justica mulher
    🧑‍🌾 agricultor jardineiro rancheiro
    👨‍🌾 fazendeiro agricultor homem jardineiro
    👩‍🌾 fazendeira agricultora jardineira mulher
    🧑‍🍳 chef cozinha cozinheiro
    👨‍🍳 cozinheiro chef homem restaurante
    👩‍🍳 cozinheira chef mulher
    🧑‍🔧 mecanico trabalhando eletricista encanador prestador servico
    👨‍🔧 mecanico eletricista encanador homem prestador servicos
    👩‍🔧 mecanica eletricista encanadora mulher prestadora servicos
    🧑‍🏭 funcionario fabrica industrial montagem trabalhador
    👨‍🏭 operario fabrica homem industria metalurgico trabalhador
    👩‍🏭 operaria fabrica industria mulher trabalhadora
    🧑‍💼 trabalhador escritorio arquiteto colarinho branco gerente negocios
    👨‍💼 funcionario escritorio arquiteto colarinho branco empresario gerente homem
    👩‍💼 funcionaria escritorio arquiteta branco colarinho empresaria gerente mulher
    🧑‍🔬 cientista biologo engenheiro fisico quimico
    👨‍🔬 cientista homem biologo fisico professor quimico
    👩‍🔬 cientista mulher biologa fisica professora quimica
    🧑‍💻 programador desenvolvedor inventor software tecnologo
    👨‍💻 tecnologo codificador computador criador desenvolvedor homem inventor programador software
    👩‍💻 tecnologa codificadora computador criadora desenvolvedora inventora mulher programadora software
    🧑‍🎤 cantor ator entretenimento estrela rock
    👨‍🎤 cantor homem artista ator pop rock
    👩‍🎤 cantora artista atriz mulher pop rock
    🧑‍🎨 artista paleta
    👨‍🎨 artista plastico homem pintor pintura quadros
    👩‍🎨 artista plastica mulher pintura
    🧑‍✈️ piloto aviao
    👨‍✈️ piloto aviao homem
    👩‍✈️ piloto aviao mulher garota guria voando
    🧑‍🚀 astronauta foguete
    👨‍🚀 astronauta homem espaco foguete
    👩‍🚀 astronauta mulher espaco foguete
    🧑‍🚒 bombeiro caminhao bombeiros
    👨‍🚒 bombeiro homem caminhao corpo bombeiros fogo incendio
    👩‍🚒 bombeira caminhao corpo bombeiros fogo incendio mulher
    👮 policial autoridade multar pessoa policia prender
    👮‍♂️ policial homem policia tira
    👮‍♀️ policial mulher autoridade multar policia prender tira
    🕵️ detetive espiao investigador rosto lupa
    🕵️‍♂️ detetive homem espiao investigador
    🕵️‍♀️ detetive mulher espia espionar investigadora investigar
    💂 guarda londres palacio pessoas seguranca
    💂‍♂️ guarda homem seguranca
    💂‍♀️ guarda mulher buckingham londres palacio realeza seguranca
    🥷 ninja assassino furtividade guerra habilidades luta lutador oculto pessoa soldado
    👷 trabalhador construcao civil capacete chapeu construir pessoa
    👷‍♂️ pedreiro construcao homem operario
    👷‍♀️ pedreira capacete construcao contrucao mulher operaria operario pedreiro
    🫅 pessoa coroa monarca nobre princesa principe rainha real realeza rei reino
    🤴 principe realeza rei
    👸 princesa conto coroa fadas fantasia loira menina mulher pessoas rainha
    👳 pessoa turbante
    👳‍♂️ homem turbante
    👳‍♀️ mulher turbante
    👲 homem bone chapeu chines gua pi mao guapimao pessoas
    🧕 mulher veu cabeca hijab lenco
    🤵 pessoa smoking festa gala homem noivo
    🤵‍♂️ homem smoking
    🤵‍♀️ mulher smoking
    👰 pessoa veu casamento noiva pessoas
    👰‍♂️ noivo veu
    👰‍♀️ noiva veu
    🤰 gravida estou gravidez mulher
    🫃 homem gravido barriga cheia cheio comi demais excesso peso gravidez inchado pessoa
    🫄 pessoa gravida barriga cheia cheio comi demais excesso peso gravidez inchada
    🤱 amamentando amamentacao bebe leite mae materno nenem
    👩‍🍼 mulher alimentando bebe amamentacao amamentando amor mae mamae nascido nenem pessoa recem
    👨‍🍼 homem alimentando bebe amamentacao amamentando amor nenem pai papai pessoa recem nascido
    🧑‍🍼 pessoa alimentando bebe amamentacao amamentar homem mae mulher nenem pai recem nascido
    👼 bebe anjo conto fadas rosto
    🎅 papai noel comemoracao festas natal
    🤶 mamae noel comemoracao natal vovo
    🧑‍🎄 noel chapeu feliz festas gorro mamae natal pessoa
    🦸 super heroi bem boa bom heroina homem superman superpoder
    🦸‍♂️ homem super heroi bom superpoder
    🦸‍♀️ super heroina boa heroi mulher superpoder
    🦹 supervilao bandido criminoso mal malvado mau superpoder vilao
    🦹‍♂️ homem supervilao criminoso mal superpoder vilao
    🦹‍♀️ supervila criminosa ma mulher superpoder vila
    🧙 mago bruxa fantasia feiticeira feiticeiro feitico maga magia rpg
    🧙‍♂️ homem mago feiticeiro
    🧙‍♀️ maga bruxa feiticeira
    🧚 fada asas conto encantado fantasia ser
    🧚‍♂️ homem fada
    🧚‍♀️ mulher fada
    🧛 vampiro assustador bruxas dia dracula fantasia halloween monstro sangue terror
    🧛‍♂️ homem vampiro dracula
    🧛‍♀️ mulher vampira
    🧜 pessoa sereia canto cauda contos criatura fada fundo mar oceano ser encantado sirene tridente
    🧜‍♂️ sereio tritao
    🧜‍♀️ sereia
    🧝 elfo duende fantasia legolas magia magico mistico rpg ser encantado
    🧝‍♂️ elfo homem duende
    🧝‍♀️ elfa duende mulher
    🧞 genio desejos fantasia lampada magica mistico
    🧞‍♂️ homem genio
    🧞‍♀️ mulher genio
    🧟 zumbi apocalipse assustador bruxas dia halloween morto vivo terror
    🧟‍♂️ homem zumbi cazumbi
    🧟‍♀️ mulher zumbi cazumbi
    🧌 troll conto fadas fantasia gigante monstro ogro
    💆 pessoa recebendo massagem facial dor cabeca pele relaxar rosto spa tensao
    💆‍♂️ homem recebendo massagem facial acalmar dor cabeca menino relaxamento relaxar rosto salao tensao tenso
    💆‍♀️ mulher recebendo massagem facial relaxamento
    💇 pessoa cortando cabelo beleza corte salao
    💇‍♂️ homem cortando cabelo barbeiro beleza corte menino salao
    💇‍♀️ mulher cortando cabelo corte salao beleza
    🚶 pessoa andando andar caminhada caminhar passo pedestre perambulando
    🚶‍♂️ homem andando andar caminhar caminhando
    🚶‍♀️ mulher andando andar caminhada caminhando caminhar passeio pedestre perambulando
    🧍 pessoa pe
    🧍‍♂️ homem pe
    🧍‍♀️ mulher pe
    🧎 pessoa ajoelhando ajoelhado ajoelhar joelhos pedir favor
    🧎‍♂️ homem ajoelhando ajoelhado
    🧎‍♀️ mulher ajoelhando ajoelhada
    🧑‍🦯 pessoa bengala cego acessibilidade
    👨‍🦯 homem bengala cego accessibilidade
    👩‍🦯 mulher bengala cego accessibilidade cega deficiencia visual
    🧑‍🦼 pessoa cadeira rodas motorizada acessibilidade
    👨‍🦼 homem cadeira rodas motorizada acessibilidade
    👩‍🦼 mulher cadeira rodas motorizada acessibilidade
    🧑‍🦽 pessoa cadeira rodas manual acessibilidade
    👨‍🦽 homem cadeira rodas manual acessibilidade
    👩‍🦽 mulher cadeira rodas manual acessibilidade
    🏃 pessoa correndo correr corrida esporte maratona maratonista pressa
    🏃‍♂️ homem correndo corrida esporte maratona
    🏃‍♀️ mulher correndo corredora corrida esporte garota guria maratona menina pressa rapida rapido
    💃 mulher dancando bailarina danca flamenco pessoas salsa tango vamos dancar
    🕺 homem dancando
    🕴️ homem terno levitando
    👯 pessoas orelhas coelho amigas dancar dancarinas festa gemeas melhores
    👯‍♂️ homens orelhas coelho dancarino festa homem meninos
    👯‍♀️ mulheres orelhas coelho dancarinas festa orelha
    🧖 pessoa sauna banho homem mulher relaxar spa
    🧖‍♂️ homem sauna
    🧖‍♀️ mulher sauna
    🧗 pessoa escalando alpinista escalada escalar esporte montanha
    🧗‍♂️ homem escalando escalar
    🧗‍♀️ mulher escalando escalar
    🤺 esgrimista esgrima espada esporte pessoa
    🏇 corrida cavalos cavalo esporte jockey joquei
    ⛷️ esquiador esporte esqui frio neve
    🏂 praticante snowboard esporte inverno neve ski
    🏌️ golfista bola esporte golf golfe jogando
    🏌️‍♂️ homem golfista golfe jogando
    🏌️‍♀️ mulher golfista bola esporte garota golf golfe menina
    🏄 surfista esporte onda ondas pessoa praia prancha surf
    🏄‍♂️ homem surfista surfando
    🏄‍♀️ mulher surfista esporte garota guria mar menina onda praia surfando surfe
    🚣 pessoa remando barco bote canoa mar oceano remo rio
    🚣‍♂️ homem remando esporte remador remo
    🚣‍♀️ mulher remando barco caiaque canoa esporte garota menina pescaria remadora remo rio
    🏊 pessoa nadando esporte nadar natacao olimpiada triatlo
    🏊‍♂️ homem nadando nadar natacao
    🏊‍♀️ mulher nadando esporte homem nadadora nado natacao olimpiada triatlo
    ⛹️ pessoa jogando basquete arremesso atleta bater bola cesta esporte jogador lance livre
    ⛹️‍♂️ homem jogando basquete bola esporte
    ⛹️‍♀️ mulher jogando basquete basketball bola esporte garota jogadora jogo menina
    🏋️ pessoa levantando peso bodybuilder esporte fisiculturista forca levantar
    🏋️‍♂️ homem levantando peso esporte forca
    🏋️‍♀️ mulher levantando peso esporte forca garota guria levantadora levantar malhar menina
    🚴 ciclista bicicleta bike ciclismo esporte pedalar
    🚴‍♂️ homem ciclista bicicleta esporte passeio
    🚴‍♀️ mulher ciclista bicicleta bike ciclismo esporte garota guria menina passeio pedalando pedalar
    🚵 pessoa fazendo mountain bike bicicleta ciclismo ciclista esporte montanha pedalando trilha
    🚵‍♂️ homem fazendo mountain bike bicicleta ciclista
    🚵‍♀️ mulher fazendo mountain bike bicicleta ciclista esporte garota guria menina montanha pedalar
    🤸 pessoa fazendo estrela animada animado esporte estrelinha feliz ginasta ginastica
    🤸‍♂️ homem fazendo estrela animado esporte estrelinha feliz ginastica menino virar
    🤸‍♀️ mulher fazendo estrela animada esporte feliz ginasta ginastica menina virar
    🤼 pessoas lutando combate esporte greco romana livre luta lutador pessoa torneio
    🤼‍♂️ homens lutando combate esporte greco romana homem livre luta lutador torneio
    🤼‍♀️ mulheres lutando combate esporte greco romana livre luta lutadora mulher torneio
    🤽 pessoa jogando polo aquatico competicao esporte piscina
    🤽‍♂️ homem jogando polo aquatico esporte jogador piscina
    🤽‍♀️ mulher jogando polo aquatico esporte jogadora menina piscina
    🤾 handebol atleta bola esporte gol handball jogador passe pessoa
    🤾‍♂️ jogador handebol bola esporte handball homem jogando menino quadra
    🤾‍♀️ jogadora handebol bola esporte gol handball jogando menina mulher passe quadra
    🤹 malabarista equilibrio habilidade malabares malabarismo multitarefa
    🤹‍♂️ homem malabarista equilibrio habilidade malabares malabarismo multitarefa
    🤹‍♀️ mulher malabarista equilibrio habilidade malabarismo multitarefa
    🧘 pessoa posicao lotus cruzadas ioga meditacao pernas postura relaxar serenidade yoga zen
    🧘‍♂️ homem posicao lotus ioga meditacao yoga
    🧘‍♀️ mulher posicao lotus ioga meditacao yoga
    🛀 pessoa tomando banho agua banheira espuma
    🛌 pessoa deitada cama boa cochilo dormindo dormir hotel noite soneca sono
    🧑‍🤝‍🧑 pessoas maos dadas amigos casal gemeos parceiros parceria pessoa
    👭 duas mulheres maos dadas amigas casal gemeas parceiras parceria pessoa
    👫 homem mulher maos dadas amigos casal pessoas
    👬 dois homens maos dadas amigos casal gemeos homem irmaos namorados pessoas
    💏 beijo amor beijar casal coracao pessoas romance
    👩‍❤️‍💋‍👨 beijo mulher homem amor beijar casal coracao pessoas romance
    👨‍❤️‍💋‍👨 beijo homem amor beijar casal coracao pessoas romance
    👩‍❤️‍💋‍👩 beijo mulher amor beijar casal coracao pessoas romance
    💑 casal apaixonado coracao pessoas romance
    👩‍❤️‍👨 casal apaixonado mulher homem coracao pessoas romance
    👨‍❤️‍👨 casal apaixonado homem coracao pessoas romance
    👩‍❤️‍👩 casal apaixonado mulher coracao pessoas romance
    🗣️ silhueta falando berro cabeca grito voz
    👤 silhueta busto misterio pessoas sombra
    👥 silhueta bustos amigos busto dupla pessoas
    🫂 pessoas se abracando abraco adeus amizade amor carinho conforto obrigado ola
    👪 familia filho mae pai pessoas
    🧑‍🧑‍🧒 familia adulto crianca
    🧑‍🧑‍🧒‍🧒 familia adulto crianca adultos criancas filha filho
    🧑‍🧒 familia adulto crianca
    🧑‍🧒‍🧒 familia adulto crianca criancas
    👣 pegadas corpo gravura pe pes descalcos rastro
    🫆 impressao digital identidade investigacao forense seguranca
    🐵 rosto macaco animal
    🐒 macaco animal
    🦍 gorila animal macaco
    🦧 orangotango macaco primata
    🐶 rosto cachorro animal
    🐕 cachorro animal cao
    🦮 cao guia acessibilidade cachorro cadela cega cego cegueira deficiencia visual labrador
    🐕‍🦺 cao servico accessibilidade assistencia cachorro cadela guia pastor alemao
    🐩 poodle animal cachorro
    🐺 rosto lobo animal
    🦊 rosto raposa animal bicho
    🦝 guaxinim animal astuto curioso travesso
    🐱 rosto gato animal felino gatinho
    🐈 gato animal felino
    🐈‍⬛ gato preto animal azar dia bruxas felino gata halloween miado miau
    🦁 rosto leao animal zodiaco
    🐯 rosto tigre animal
    🐅 tigre animal
    🐆 leopardo animal onca
    🐴 rosto cavalo animal equino
    🫎 alce animal cervo chifres galhada mamifero rena
    🫏 burro animais animal asno jegue mamifero mula relinchar relincho teimosa teimoso
    🐎 cavalo animal corrida equestre
    🦄 rosto unicornio animal
    🦓 zebra animal listra listras
    🦌 cervo animal veado
    🦬 bisao animal bisonte bufalo rebanho
    🐮 rosto vaca animal fazenda leite muuu vaquinha
    🐂 boi animal touro zodiaco
    🐃 bufalo asiatico agua animal
    🐄 vaca animal fazenda
    🐷 rosto porco animal
    🐖 porco animal
    🐗 javali animal
    🐽 nariz porco animal rosto
    🐏 carneiro animal aries chifre zodiaco
    🐑 ovelha animal fazenda la
    🐐 cabra animal bode capricornio zodiaco
    🐪 camelo animal so corcova deserto dromedario
    🐫 camelo duas corcovas animal asiatico corcova deserto
    🦙 lhama alpaca animal guanaco la vicunha
    🦒 girafa animal
    🐘 elefante animal
    🦣 mamute animal extinto grande lanoso pre historico presa
    🦏 rinoceronte animal
    🦛 hipopotamo animal
    🐭 rosto camundongo animal ratinho rato
    🐁 camundongo animal ratinho
    🐀 rato animal ratazana
    🐹 rosto hamster animal
    🐰 rosto coelho animal
    🐇 coelho animal coelhinho pascoa
    🐿️ esquilo animal
    🦫 castor animal dentuco represa
    🦔 porco espinho animal espinhoso ourico
    🦇 morcego animal vampiro
    🐻 rosto urso animal
    🐻‍❄️ urso polar artico branco
    🐨 coala animal
    🐼 rosto panda animal
    🦥 preguica bicho devagar lenta lentidao preguicosa preguicoso
    🦦 lontra brincalhona pesca
    🦨 gamba fedida fedido fedor
    🦘 canguru animal australia filhote joey marsupial pula pulo salto
    🦡 texugo animal incomodar ratel mel
    🐾 patas animal pata patinhas cachorro pegada
    🦃 peru animal ave natal
    🐔 galinha animal ave
    🐓 galo animal ave
    🐣 pintinho chocando animal ave bebe filhote galinha pinto
    🐤 pintinho perfil animal ave bebe filhote galinha pinto rosto
    🐥 pintinho frente animal ave bebe fihote galinha olhando pinto
    🐦 passaro animal
    🐧 pinguim animal antartica frio
    🕊️ pomba branca animal ave passaro paz
    🦅 aguia passaro
    🦆 pato animal passaro
    🦢 cisne animal ave passaro patinho feio
    🦉 coruja passaro sabedoria
    🦤 dodo animal ave extinto grande mauricio passaro
    🪶 pena leve passaro plumagem voo
    🦩 flamingo ave extravagante tropical
    🦚 pavao animal ave colorido orgulhoso pavoa pomposo
    🦜 papagaio animal ave fala passaro pirata repete
    🪽 asa angelical anjo ascender aviacao celestial mitologia passaro voando voar alto
    🐦‍⬛ passaro preto animal ave bico corvo gralha passarinho
    🪿 ganso animal ave bobo gansos grasno marreco passaro pato
    🐦‍🔥 fenix fantasia imortal passaro fogo reemergir reencarnacao reencarnar reincarnacao renascer renascimento reviver transformacao
    🐸 sapo animal rosto
    🐊 crocodilo animal jacare
    🐢 tartaruga animal
    🦎 lagartixa animal lagarto reptil
    🐍 cobra animal reptil serpente
    🐲 rosto dragao animal
    🐉 dragao animal game of thrones
    🦕 sauropode braquiosaurus braquiossauro brontossauro brontossuro dinossauro diplodoco diplodocus
    🦖 tiranossauro rex dinossauro t
    🐳 baleia esguichando agua animal esguicho
    🐋 baleia animal mar oceano
    🐬 golfinho animal oceano
    🦭 foca animal marinho leao oceano
    🐟 peixe animal peixes pesca pescar signo zodiaco
    🐠 peixe tropical animal
    🐡 baiacu animal peixe
    🦈 tubarao peixe
    🐙 polvo animal oceano octopus
    🐚 caramujo animal concha mar espiral
    🪸 coral mar mudanca climatica oceano recife
    🪼 agua viva ai animal aquario ferrao invertebrado mar marinha medusa oceano queimadura tentaculos
    🦀 caranguejo animal marinho cancer signo zodiaco
    🦞 lagosta animal bisque caldo fruto mar garras
    🦐 camarao animal comida crustaceo
    🦑 lula animal comida molusco
    🦪 ostra frutos mar mergulho perola
    🐌 caracol animal escargot
    🦋 borboleta beleza inseto
    🐛 inseto animal centopeia lagarta
    🐜 formiga animal inseto
    🐝 abelha animal inseto natureza
    🪲 besouro animal bicho inseto
    🐞 joaninha animal besouro inseto tipo
    🦗 grilo gafanhoto inseto
    🪳 barata animal baratas inseto nojento nojo praga
    🕷️ aranha animal dias bruxas halloween inseto
    🕸️ teia aranha halloween inseto
    🦂 escorpiao animal deserto inseto zodiaco
    🦟 mosquito aedes aegypti amarela animal chicungunha dengue doenca febre inseto malaria pernilongo virus zica
    🪰 mosca animal apodrecendo doenca inseto larva varejeira praga
    🪱 minhoca anelideo animal parasita verme
    🦠 microbio ameba bacteria ciencia virus
    💐 buque aniversario flor planta romance
    🌸 flor cerejeira cereja planta primavera
    💮 flor branca carimbo parabens
    🪷 lotus beleza budismo calma flor hinduismo india paz pureza serenidade vietna
    🏵️ roseta flor amarela planta primavera
    🌹 rosa flor
    🥀 flor murcha morrendo murchando
    🌺 hibisco flor planta primavera
    🌻 girassol flor planta
    🌼 flor florescer planta
    🌷 tulipa flor
    🪻 jacinto arbusto bluebonnet flor cranio dragao lavanda lilas lupinus planta primavera roxo violeta
    🌱 muda planta brotar broto jovem plantinha
    🪴 vaso planta casa chato decoracao nutrir plantar samambaia sem utilidade
    🌲 conifera arvore pinheiro floresta natal pinheirinho
    🌳 arvore caidica cheia desfolha natureza
    🌴 palmeira arvore coqueiro
    🌵 cacto deserto natureza planta seca
    🌾 planta arroz comida espiga fazenda graos
    🌿 erva folha planta
    ☘️ trevo irlanda irlandes planta tres folhas
    🍀 trevo quatro folhas irlandes planta sorte sortudo
    🍁 folha bordo caida vermelha maple outono
    🍂 folhas caidas cair folha outono
    🍃 folha ao vento soprando
    🪹 ninho vazio aninhando galhos lar passarinho passaro
    🪺 ninho ovos aninhando galhos lar ovo passarinho passaro
    🍄 cogumelo champignon fungo mario planta
    🪾 arvore seca sem folhas inverno
    🍇 uvas fruta uva
    🍈 melao fruta
    🍉 melancia fruta
    🍊 tangerina citrica fruta laranja
    🍋 limao azedo citrico fruta lima siciliano
    🍋‍🟩 lima acidez caipirinha citrica citrico drink fruta limao limonada tequila tropical verde
    🍌 banana fruta
    🍍 abacaxi comida fome fruta
    🥭 manga comida fruta tropical
    🍎 maca vermelha fruta
    🍏 maca verde comida fome fruta
    🍐 pera comida fome fruta
    🍑 pessego fruta
    🍒 cereja comida fome fruta frutas vermelhas
    🍓 morango comida fome fruta frutas vermelhas
    🫐 mirtilos alimento azul baga blueberry comida fruta mirtilo silvestre
    🥝 kiwi comida fruta
    🍅 tomate fruta fruto legume vegetal
    🫒 azeitona alimento comida oliveira
    🥥 coco fruta palmeira pina colada
    🥑 abacate comida fruta
    🍆 berinjela beringela comida legume vegetal
    🥔 batata comida fome legume vegetal
    🥕 cenoura comida fome legume salada vegetal
    🌽 milho comida espiga fome
    🌶️ pimenta apimentada apimentado tempero
    🫑 pimentao alimento capsicum comida pimenta verde vegetal
    🥒 pepino comida fome legume picles salada vegetal
    🥬 verdura alface bok choy comida couve hamburguer repolho chines salada
    🥦 brocolis brocoli
    🧄 alho tempero
    🧅 cebola tempero
    🥜 amendoim comida
    🫘 feijoes alimento comida feijao grao legume
    🌰 castanha planta
    🫚 gengibre cerveja comida erva especiaria natural raiz saude tempero
    🫛 vagem comida edamame ervilha feijao grao legume leguminosa pe vegetal
    🍄‍🟫 cogumelo marrom champignon comida fungo fungos natureza trufa vegetal vegetariano
    🫜 tuberculo beterraba legume nabo raiz vegetal
    🍞 pao forma fatiar restaurante torrada tostex
    🥐 croissant cafe manha comida fome pao
    🥖 baguete bisnaga comida pao frances
    🫓 pao sirio alimento arepa comida lavash naan folha pita
    🥨 pretzel pao torcido
    🥯 bagel cafe manha chimia comida confeitaria pao rosca rosquinha
    🥞 panquecas cafe manha comida crepes fome
    🧇 waffle doce gofre wafel wafle
    🧀 queijo comida fome suico
    🍖 carne osso churras churrasco restaurante
    🍗 coxa frango aves comida coxinha fome osso peru restaurante
    🥩 corte carne bife vermelha costela cordeiro costeleta porco
    🥓 bacon comida fome toucinho
    🍔 hamburguer burguer cheese restaurante
    🍟 batata frita comida fast food fome fritas lanchonete restaurante
    🍕 pizza fatia restaurante
    🌭 cachorro quente hot dog pao salsicha vina
    🥪 sanduiche pao forma
    🌮 taco comida mexicana mexicano tacos
    🌯 burrito comida mexicana mexicano
    🫔 tamale alimento comida enrolado mexicano milho pamonha
    🥙 pao recheado comida kebab recheio wrap
    🧆 falafel almondega grao bico
    🥚 ovo comida fome
    🍳 ovo frito comida culinaria frigideira estrelado restaurante
    🥘 cacarola comida fome paella panela rasa
    🍲 panela ensopado restaurante tigela comida
    🫕 fondue alimento chocolate comida derretido panela queijo suico
    🥣 tigela colher cafe manha cereal prato sopa
    🥗 salada verde comida fome restaurante
    🍿 pipoca balde cinema
    🧈 manteiga laticinio margarina
    🧂 sal comida condimento sabor saleiro salgado
    🥫 comida enlatada lata
    🍱 bento almoco japones caixa restaurante
    🍘 biscoito arroz bolacha cracker
    🍙 arroz japones bolinho comida fome onigiri restaurante
    🍚 arroz cozido comida fome restaurante
    🍛 arroz curry restaurante
    🍜 lamen comida fome macarrao miojo quentinha ramen restaurante sopa tigela
    🍝 espaguete comida fome italiano macarrao macarronada restaurante
    🍠 batata assada doce restaurante
    🍢 oden espetinho frutos mar restaurante
    🍣 sushi comida japonesa restaurante japones sashimi
    🍤 camarao frito empanado restaurante tempura
    🍥 bolinho peixe croquete redemoinho restaurante
    🥮 bolo lunar lua comida confeitaria festival chines outono yuebing
    🍡 dango bolinho mochi espetinho japones comida doce fome mochiko sobremesa
    🥟 bolinho asiatico chines dumpling empanada gyoza jiaozi massa pierogi potsticker
    🥠 biscoito sorte chines fortuna profecia
    🥡 caixa viagem caixinha levar delivery marmita
    🍦 sorvete italiano doce fome sobremesa casquinha massa
    🍧 raspadinha gelo restaurante sobremesa
    🍨 sorvete creme gelo restaurante sobremesa
    🍩 donut comida fome restaurante rosquinha sonho doce
    🍪 biscoito bolacha comida cookie doce fome sobremesa
    🎂 bolo aniversario comemoracao doce feliz festa niver
    🍰 pao lo morango bolo recheado doce fatia restaurante sobremesa
    🧁 cupcake acucar bolinho bolo comida confeitaria confeito doce sobremesa torta
    🥧 torta abobora carne doce fatia fruta maca padaria recheio salgado
    🍫 chocolate barra doce fome
    🍬 bala balinha doce
    🍭 pirulito bala doce
    🍮 pudim leite ovos restaurante
    🍯 pote mel restaurante
    🍼 mamadeira bebe leite leitinho mamar nenem
    🥛 copo leite
    ☕ cafe cafeina cafezinho cha inverno quente
    🫖 bule alimento bebida cha chaleira comida infusao
    🍵 xicara cha sem alca bebida verde
    🍶 saque bar bebida copo garrafa japones restaurante
    🍾 garrafa champanhe aniversario bar champagne champanha cidra comemorar espumante estourar festa parabens
    🍷 vinho bar bebida calice restaurante taca
    🍸 coquetel bar beber bebida cachaca happy hour martini restaurante taca
    🍹 bebida tropical bar coquetel frutas drink happy hour restaurante
    🍺 cerveja bar bebida caneca chopp gelada happy hour restaurante
    🍻 canecas cerveja bar caneca chope chopp restaurante
    🥂 tacas brindando brinde champagne champanhe comemoracao taca tim
    🥃 copo bar bebida drink whisky
    🫗 derramando liquido acabou acidente agua bebida copo derramar derrubar fim ops pingar vazio
    🥤 copo canudo agua refrigerante suco
    🧋 cha perolado bebida bolha bubble tea comida leite perola poba
    🧃 suco caixa caixinha suquinho
    🧉 mate bebida chimarrao cuia terere
    🧊 cubo gelo gelado iceberg
    🥢 hashi comida japonesa pauzinhos
    🍽️ prato talheres almoco faca fome garfo jantar ao lado restaurante
    🍴 garfo faca almoco comer comida fome jantar restaurante talher talheres
    🥄 colher talher
    🔪 faca cozinha chef cozinhar
    🫙 jarro armazenar condimento conserva jarra molho nada pote recipiente vazio vidro
    🏺 anfora ornamento chines vaso
    🎃 abobora halloween comemoracao dia bruxas jack lanterna
    🎄 arvore natal comemoracao pinheirinho
    🎆 fogos artificio ano novo comemoracao
    🎇 vela estrela comemoracao fogo artificio
    🧨 bombinha artificio bomba chiando dinamite estourar explosivo faisca fogo luz pirotecnia roubada
    ✨ brilhos brilhantes estrelas faiscas magica
    🎈 balao aniversario celebracao comemoracao festa parabens
    🎉 cone festa alegria aniversario celebrar comemoracao eba oba parabens
    🎊 confete bola celebracao comemoracao eba oba parabens
    🎋 arvore tanabata comemoracao estrelas festival japonesa papel tiras
    🎍 decoracao pinhos bambu comemoracao pinhas japones pinha
    🎎 bonecas japonesas comemoracao festival japanesas japones
    🎏 bandeira carpas comemoracao koinobori
    🎐 carrilhao vento sino som
    🎑 contemplacao lua cerimonia comemoracao
    🧧 envelope vermelho boa sorte dinheiro hongbao lai see presente
    🎀 laco fita comemoracao presente
    🎁 presente comemoracao embrulhado mimo
    🎗️ fita lembrete celebracao comemoracao laco
    🎟️ ingresso cinema entrada ticket
    🎫 ingresso entretenimento
    🎖️ medalha militar condecoracao premio
    🏆 trofeu campea campeao premio
    🏅 medalha esportiva vitoria
    🥇 medalha ouro 1o lugar 1 vitoria
    🥈 medalha prata 2o lugar 2 segundo
    🥉 medalha bronze 3o lugar 3 terceiro
    ⚽ bola futebol jogar
    ⚾ bola beisebol esportes
    🥎 softbol bola esporte luva softball
    🏀 bola basquete cesta esporte jogo
    🏐 bola volei jogar jogo
    🏈 bola futebol americano esporte super bowl
    🏉 bola rugby americano esporte futebol
    🎾 tenis bola esporte raquete
    🥏 frisbee disco esporte ultimate voador
    🎳 boliche bola jogo strike
    🏏 criquete betes bola jogo taco
    🏑 hoquei campo bola jogo taco
    🏒 hoquei gelo disco jogo taco
    🥍 lacrosse bastao bola esporte gol raquete taco
    🏓 pingue pongue mesa pingpong raquete tenis
    🏸 badminton jogo peteca raquete
    🥊 luva boxe esporte luta
    🥋 quimono artes marciais esporte faixa judo karate preta taekwondo uniforme
    🥅 gol esporte futebol goleira goleiro rede
    ⛳ bandeira buraco esporte golfe
    ⛸️ patins gelo patinacao
    🎣 pesca entretenimento peixe pescador pescaria recreacao vara
    🤿 mascara mergulho esnorquel mergulhador scuba snorkel snorkeling
    🎽 camiseta corrida esporte faixa
    🎿 esqui bota esporte esquiar neve
    🛷 treno neve toboga
    🥌 pedra curling jogo
    🎯 alvo certeiro dardos jogo mira mosca tiro
    🪀 ioio brinquedo flutua
    🪁 pipa papagaio planar voar
    🔫 pistola d agua arma ferramenta revolver
    🎱 bilhar bola oito jogo
    🔮 bola cristal adivinhacao destino futuro prever
    🪄 varinha magica bruxa condao magia mago
    🎮 videogame controle game jogo jogos playstation video xbox
    🕹️ joystick atari controle game jogo video videogame
    🎰 caca niquel aposta azar cassino jogo maquina
    🎲 jogo dado dados sorte
    🧩 quebra cabeca dica encaixe peca
    🧸 ursinho pelucia bichinho brinquedo enchimento urso
    🪅 pinhata cinco maio comemoracao doce festa festival
    🪩 globo espelhos balada boate bola brilho danca dancar discoteca espelhado espelho festa night
    🪆 boneca russa matriosca matrioska
    ♠️ naipe espadas baralho carta jogo
    ♥️ naipe copas baralho carta jogo s2
    ♦️ naipe ouros baralho carta jogo ouro
    ♣️ naipe paus baralho carta jogo
    ♟️ peao xadrez truque
    🃏 curinga baralho carta coringa jogo joker
    🀄 dragao vermelho mahjong jogo peca
    🎴 carta flores baralho hanafuda jogo
    🎭 mascara arte ator atriz drama dramatica entretenimento espetaculo peca performance teatro
    🖼️ quadro emoldurado arte moldura museu pintura
    🎨 paleta tintas arte artista artistica museu pintor pintura tinta
    🧵 carretel agulha barbante costura linha
    🪡 agulha costura alfaiataria bordados linha pontos suturas vagonite
    🧶 novelo bola croche la trico tricotar
    🪢 amarrar corda cordel emaranhado fio laco marinheiro
    🌍 globo mostrando europa africa terra
    🌎 globo mostrando americas america terra
    🌏 globo mostrando asia oceania australia planeta terra
    🌐 globo meridianos
    🗺️ mapa mundi geografia mundo
    🗾 mapa japao
    🧭 bussola magnetica direcao ima magnetico navegacao norte orientacao pontos cardeais
    🏔️ montanha neve alpes frio
    ⛰️ montanha natureza
    🌋 vulcao erupcao vulcanica lava natureza
    🗻 monte fuji montanha
    🏕️ acampamento barraca
    🏖️ praia guarda sol
    🏜️ deserto clima seco
    🏝️ ilha deserta palmeira praia
    🏞️ parque nacional rio reserva florestal
    🏟️ estadio arena
    🏛️ predio grego arquitetura classico
    🏗️ construcao guindaste obra
    🧱 tijolo argamassa argila cimento muro parede terra
    🪨 pedra pedregulho pesado rocha seixo solido
    🪵 madeira lenha serrada tora tronco
    🛖 cabana abrigo casa yurt
    🏘️ casas
    🏚️ casa abandonada
    🏠 casa construcao domicilio lar residencia
    🏡 casa jardim construcao lar
    🏢 edificio comercial escritorio
    🏣 correio japones oriental predio
    🏤 correio europeu predio
    🏥 hospital doente internado medico predio
    🏦 banco predio
    🏨 hotel predio
    🏩 motel amor hotel predio
    🏪 loja conveniencia 24 horas 24h predio
    🏫 escola colegio predio
    🏬 loja departamentos estabelecimento comercial
    🏭 fabrica predio
    🏯 castelo japones pagoda pagode predio
    🏰 castelo europeu medieval predio
    💒 capela casamento romance
    🗼 torre toquio japao
    🗽 estatua liberdade
    ⛪ igreja capela crista cristao missa predio religiao
    🕌 mesquita isla muculmano religiao
    🛕 templo hindu
    🕍 sinagoga judaismo judeu judia religiao templo
    ⛩️ santuario japones oriental religiao xintoismo
    🕋 caaba isla muculmano religiao
    ⛲ fonte agua chafariz praca
    ⛺ barraca acampamento acampar
    🌁 enevoado bruma cerracao neblina nevoa nevoeiro
    🌃 noite estrelada cidade estrelas predios
    🏙️ cidade predios urbano
    🌄 aurora sobre montanhas montanha nascer sol manha
    🌅 aurora sobre agua amanhecer natureza oceano rio sol manha nascendo
    🌆 cidade ao anoitecer noite paisagem sol predio
    🌇 sol anoitecer calor cidade entardecer sobre predios predio
    🌉 ponte noite pontilhao
    ♨️ chamas calor fogo fumaca quente
    🎠 carrossel cavalo entretenimento parque diversao
    🛝 escorregador brincar brinquedo escorregar parque diversoes parquinho playground
    🎡 roda gigante entretenimento parque diversoes
    🎢 montanha russa entretenimento parque diversoes tematico
    💈 barbearia barbeiro barber pole cortar cabelo poste
    🎪 circo entretenimento lona tenda
    🚂 locomotiva trem vapor veiculo
    🚃 vagao trem bonde eletrico ferroviario transporte trolebus veiculo
    🚄 trem alta velocidade bala japones trens veiculo veloz
    🚅 trem alta velocidade japones bala ferrovia japao veloz viagem
    🚆 trem ferrovia veiculo
    🚇 metro trem tunel subterraneo veiculo
    🚈 trem urbano chegada cheguei leve veiculo
    🚉 estacao trem metro
    🚊 bonde eletrico trolebus veiculo
    🚝 monotrilho trem veiculo
    🚞 estrada ferro montanha carro teleferico veiculo
    🚋 bonde eletrico carro trolebus veiculo
    🚌 onibus transporte publico veiculo
    🚍 onibus se aproximando veiculo
    🚎 trolebus bonde eletrico onibus movido eletricidade veiculo
    🚐 van mini onibus veiculo veraneio
    🚑 ambulancia veiculo
    🚒 carro corpo bombeiros bombeiro caminhao fogo incendio veiculo
    🚓 viatura policial carro patrulha policia veiculo
    🚔 viatura policial se aproximando policia veiculo
    🚕 taxi veiculo
    🚖 taxi se aproximando chegada transporte veiculo
    🚗 carro automovel veiculo
    🚘 carro se aproximando automovel carona chegada veiculo
    🚙 suv carro trailer veiculo recreacional
    🛻 caminhonete automovel cacamba caminhao carro picape pick up pickup transporte veiculo
    🚚 caminhao entrega veiculo
    🚛 caminhao articulado semi trailer veiculo
    🚜 trator obra veiculo
    🏎️ carro corrida automobilismo
    🏍️ motocicleta corrida moto veiculo
    🛵 scooter monareta motinho moto motoca
    🦽 cadeira rodas manual acessibilidade
    🦼 cadeira rodas motorizada acessibilidade
    🛺 automovel riquixa autorriquixa tuk
    🚲 bicicleta bike veiculo
    🛴 patinete brinquedo
    🛹 skate rodinhas skatista
    🛼 patins rodas esporte patinacao roller
    🚏 ponto onibus bus busao transporte publico
    🛣️ estrada caminho viagem viajar
    🛤️ trilhos trem
    🛢️ barril oleo lata latao
    ⛽ posto gasolina abastecer alcool bomba combustivel
    🛞 roda carro circulo direcao girar pneu veiculo volante
    🚨 sirene carro policia farol policial luz viatura giratoria
    🚥 semaforo horizontal cruzamento luz sinal sinaleira transito
    🚦 semaforo vertical cruzamento luz sinal sinaleira transito
    🛑 sinal pare
    🚧 construcao simbolo
    ⚓ ancora marinha navegar sinal
    🛟 boia colete flutuar guarda vidas guardar nadar resgate salva seguranca
    ⛵ barco vela iate navegar oceano praia resort
    🛶 canoa barco
    🚤 lancha barco ferias praia veiculo verao
    🛳️ cruzeiro barco embarcacao navio passageiros veiculo
    ⛴️ balsa barco ferry boat navegar
    🛥️ barco lancha motor navio veiculo
    🚢 navio aquatico barco cruzeiro ferias veiculo viagem
    ✈️ aviao aereo veiculo viajar voar voo
    🛩️ aviao pequeno aereo jatinho jato veiculo
    🛫 aviao decolando decolar ferias fui partindo partiu viagem viajando
    🛬 aviao aterrissando aterrissagem chegando pousando veiculo voltando
    🪂 paraquedas asa delta paraquedista parasail saltar
    💺 assento cadeira poltrona
    🚁 helicoptero veiculo viagem viajar voo
    🚟 estrada ferro suspensa suspensao trem veiculo
    🚠 teleferico montanha bonde cabo suspenso usado telefericos nas montanhas veiculo
    🚡 teleferico aerea bonde gondola linha veiculo
    🛰️ satelite antena espaco
    🚀 foguete espaco veiculo
    🛸 disco voador alienigena et extra ovni terrestre
    🛎️ sineta hotel portaria sino
    🧳 mala bagagem rodinhas viagem
    ⌛ ampulheta areia tempo
    ⏳ ampulheta contando tempo areia cheia cima hora relogio
    ⌚ relogio pulso hora tempo
    ⏰ despertador alarme atrasada atrasado hora horario relogio
    ⏱️ cronometro relogio tempo
    ⏲️ relogio temporizador cronometro timer
    🕰️ relogio mesa antigo
    🕛 12 horas 12h00 doze meia noite meio dia relogio
    🕧 doze meia 12h30 relogio
    🕐 1 hora 13h 1h 1h00 relogio
    🕜 meia 1 30 13 13h30 1h30 relogio
    🕑 2 horas 14h 2h 2h00 duas relogio
    🕝 duas meia 2 30 2h30 relogio
    🕒 3 horas 15h 00 3h00 hora horario relogio tres
    🕞 tres meia 3 30 3h30 relogio
    🕓 4 horas 00 4h00 horario quatro relogio
    🕟 quatro meia 4h30 relogio
    🕔 5 horas 5h00 cinco relogio
    🕠 cinco meia 17h30 5h30 relogio
    🕕 6 horas 18h 6h00 relogio seis
    🕡 seis meia 18h30 6h30 relogio
    🕖 7 horas 19h 7h00 relogio sete
    🕢 sete meia 7 30 7h30 relogio
    🕗 8 horas 00 8h00 hora oito relogio
    🕣 oito meia 8 30 8h30 relogio
    🕘 9 horas 21h 9h00 nove relogio
    🕤 nove meia 9 30 9h30 hora relogio
    🕙 10 horas 10h00 22h dez relogio
    🕥 dez meia 10h30 22h30 relogio
    🕚 11 horas 00 11h00 onze relogio
    🕦 onze meia 11h30 23h30 relogio
    🌑 lua nova escuro negra noite
    🌒 lua crescente concava noite
    🌓 quarto crescente lua
    🌔 lua crescente convexa
    🌕 lua cheia luar
    🌖 lua minguante convexa
    🌗 quarto minguante lua
    🌘 lua minguante concava
    🌙 lua crescente
    🌚 rosto lua nova
    🌛 rosto lua quarto crescente noite
    🌜 rosto lua quarto minguante
    🌡️ termometro clima temperatura tempo
    ☀️ sol clima dia claro raios solar tempo
    🌝 rosto lua cheia
    🌞 rosto sol praia
    🪐 planeta aneis saturnino saturno
    ⭐ estrela branca media amarela astronomia
    🌟 estrela brilhante brilho cintilante luminosa reluzente
    🌠 estrela cadente cai
    🌌 via lactea ceu espaco estrelado
    ☁️ nuvem clima
    ⛅ sol tras nuvens clima nublado nuvem
    ⛈️ chuva trovao clima nuvem relampago temporal
    🌤️ sol nuvens clima ensolarado nublado nuvem
    🌥️ nublado clima nuvem sol
    🌦️ sol chuva clima nuvem
    🌧️ nuvem chuva chovendo clima
    🌨️ nuvem neve clima frio
    🌩️ nuvem trovao clima relampago
    🌪️ tornado clima furacao nuvem
    🌫️ nevoeiro clima furacao neblina nuvem
    🌬️ rosto vento clima nuvem soprar sopro
    🌀 ciclone clima espiral furacao tonto twister zonzo
    🌈 arco iris chuva clima gay lesbica lgbt lgbtqia natureza orgulho queer transgenero
    🌂 guarda chuva fechado chuvoso
    ☂️ guarda chuva acessorio clima sombrinha aberta
    ☔ sombrinha chuva acessorio clima gotas guarda
    ⛱️ guarda sol chuva clima praia sombra sombrinha
    ⚡ alta tensao eletricidade natureza perigo relampago sinal
    ❄️ floco neve clima frio
    ☃️ boneco neve clima frio inverno
    ⛄ boneco neve sem frio inverno
    ☄️ cometa espaco estrela cadente meteoro satelite
    🔥 fogo chama
    💧 gota suor engracado
    🌊 onda agua mar oceano praia surfe tsunami
    👓 oculos acessorio
    🕶️ oculos escuros sol
    🥽 oculos protecao mergulho natacao olhos ski solda soldagem
    🥼 jaleco cientista dr experiencia experimento medico roupa
    🦺 colete salva vidas emergencia refletivo seguranca
    👔 gravata acessorio roupa
    👕 camiseta camisa roupa
    👖 jeans calca roupa
    🧣 cachecol frio inverno pescoco
    🧤 luvas inverno luva mao
    🧥 casaco agasalho blusa frio jaqueta
    🧦 meias meia meiao
    👗 vestido peca unica roupa
    👘 quimono roupa vestir
    🥻 sari india indiana roupa vestido
    🩱 maio banho nadar praia roupa
    🩲 cueca banho intima nadar praia roupa sunga
    🩳 shorts banho bermuda nadar praia roupa
    👙 biquini banho piscina praia roupa
    👚 roupas femininas azul blusa camiseta feminina roupa
    🪭 leque dobravel abanar arejar balancar calor danca flertar quente refrescar timidez
    👛 bolsinha acessorio bolsa moeda niqueleira porta rosa
    👜 bolsa mao acessorio fashion mala
    👝 bolsa pequena acessorio carteira fashion
    🛍️ sacolas compras presente shopping
    🎒 mochila bolsa escola viagem viajar
    🩴 chinelo alpargatas piscina praia rasteirinha sandalia
    👞 sapato masculino acessorio sapatos
    👟 tenis corrida acessorio correr esportivo sapato
    🥾 bota trekking acampamento acampar caminhada marrom mochilao natureza sapato trilha
    🥿 sapatilha confortavel bale sapato sem fivela
    👠 sapato salto alto acessorio chique fashion moda mulher scarpin
    👡 sandalia feminina acessorio feminino medio salto
    🩰 sapatilha bale bailarina danca
    👢 bota feminina acessorio calcado medio salto
    🪮 pente cabelo afro crespo garfo pentear retro
    👑 coroa acessorio familia real game of thrones medieval rainha realeza rei reinado
    👒 chapeu feminino acessorio fashion
    🎩 cartola chapeu chique entretenimento roupa
    🎓 chapeu formatura capelo comemoracao
    🧢 bone beisebol chapeu
    🪖 capacete militar exercito guerra guerreiro soldado
    ⛑️ capacacete socorrista ajuda branca capacete cruz primeiros resgate rosto salvamento socorros vermelho
    📿 rosario oracao acessorio religiao reza terco
    💄 batom cosmeticos makeup maquiagem vermelho
    💍 anel diamante romance
    💎 pedra preciosa diamante joia
    🔇 alto falante silenciado calar mudo mute quieto silenciar silencio som
    🔈 alto falante volume baixo mudo musica silencio som
    🔉 alto falante volume medio baixo diminuir som
    🔊 alto falante volume gritar musica som
    📢 buzina alto falante aviso comunicado discurso gritar megafone
    📣 megafone aplausos comunicacao
    📯 corneta postal correios
    🔔 sino capela
    🔕 sino silenciado mudo notificacao proibido quieto sem som silencio silencioso
    🎼 partitura musical musica
    🎵 nota musical musica
    🎶 notas musicais musica nota
    🎙️ microfone estudio musica
    🎚️ controle volume musica
    🎛️ botoes giratorios controle musica
    🎤 microfone cantar entretenimento karaoke mic musica
    🎧 fones ouvido entretenimento fone musica som
    📻 radio radiola som video
    🎷 saxofone instrumento musical musica sax
    🪗 acordeao concertina instrumento musica sanfona
    🎸 guitarra instrumento musical musica
    🎹 teclado musical instrumento musica piano
    🎺 trompete instrumento musical musica
    🎻 violino instrumento musical musica
    🪕 banjo cordas instrumento musica
    🥁 tambor baquetas musica percussao
    🪘 tambor comprido atabaque batida conga instrumento percussao ritmo
    🪇 maracas chacoalhar chocalho danca festa instrumento maraca mexer musica percussao
    🪈 flauta banda flautim instrumento marcial musica orquestra pifano pife sopro tubo
    🪉 harpa amor cupido instrumento musica orquestra
    📱 telefone celular movel
    📲 telefone celular seta chamada fazer ligar receber smartphone
    ☎️ telefone gancho
    📞 telefone aparelho comunicacao
    📟 pager comunicacao
    📠 fax comunicacao maquina
    🔋 pilha bateria
    🪫 pouca bateria acabando cansado descarregada eletronico energia fim fraca pilha sem
    🔌 tomada eletrica cabo eletricidade energia plugue
    💻 laptop computador notebook pc pessoal trabalho
    🖥️ computador mesa desktop monitor
    🖨️ impressora acessorio computador documento impressao imprimir
    ⌨️ teclado acessorio computador digitacao
    🖱️ mouse acessorio computador
    🖲️ trackball acessorio bolinha computador mouse
    💽 minidisc computacao disc disco hd md mini rigido
    💾 disquete computador disco flexivel
    💿 cd blu ray computador disco dvd optico
    📀 dvd blu ray cd computador disco optico
    🧮 abaco calculadora calculo matematica numero
    🎥 camera cinema entretenimento filmar filme hollywood
    🎞️ rolo filmes cinema filme
    📽️ projetor filmes cinema filme video
    🎬 claquete cena entretenimento filme tomada
    📺 televisao canal tv video
    📷 camera foto selfie video
    📸 camera flash foto fotografia video
    📹 camera video filmadora
    📼 videocassete cassete fita vhs video
    🔍 lupa esquerda aumento busca ferramenta lente pesquisa procura
    🔎 lupa direita aumento busca ferramenta lente pesquisa procura
    🕯️ vela acesa luz
    💡 lampada eletrica ideia luz quadrinhos tenho
    🔦 lanterna eletrica ferramenta luz
    🏮 lanterna vermelha papel bar izakaya restaurante
    🪔 lampada oleo diya
    📔 caderno decorado agenda capa decoracao escola livro
    📕 livro fechado apostila
    📖 livro aberto biblioteca leitura lendo ler livraria
    📗 livro verde biblioteca caderno colegio escola estudar lendo ler livraria
    📘 livro azul apostila escola estudo leitura
    📙 livro laranja apostila cartilha
    📚 livros biblioteca estudando estudar leitura lendo ler livraria livro
    📓 caderno folhas
    📒 livro contabil caderno
    📃 pagina dobrada dobrado documento papel
    📜 pergaminho rolo papel
    📄 pagina voltada cima documento oficial papel
    📰 jornal noticias
    🗞️ jornal enrolado noticias
    📑 marcadores pagina marcador marcar
    🔖 marcador pagina livro
    🏷️ etiqueta identificar rotulo
    💰 saco dinheiro dolares
    🪙 moeda dinheiro dolar euro metal ouro prata real rica rico tesouro
    💴 nota iene cedula dinheiro grana moeda
    💵 nota dolar dinheiro moeda bancaria
    💶 nota euro cedula dinheiro grana moeda
    💷 nota libra cedula dinheiro grana moeda
    💸 dinheiro voando asas banco cedula indo embora nota
    💳 cartao credito banco debito dinheiro
    🧾 recibo contabilidade escrituracao evidencia fatura prova
    💹 grafico subindo iene ascendente ascensao crescimento dinheiro alta mercado
    ✉️ envelope carta correspondencia mail email
    📧 mail carta comunicacao correspondencia
    📨 envelope chegando carta comunicacao correspondencia mail nova recebida
    📩 envelope seta carta comunicacao correspondencia mail email
    📤 bandeja saida caixa comunicacao correspondencia enviada
    📥 bandeja entrada caixa comunicacao correspondencia mail email recebida recebido
    📦 pacote caixa embrulho
    📫 caixa correio fechada bandeira levantada correspondencia
    📪 caixa correio fechada bandeira abaixada correspondencia vazia
    📬 caixa correio aberta bandeira levantada correspondencia
    📭 caixa correio aberta bandeira abaixada correspondencia vazia
    📮 caixa correio carta correspondencia enviar
    🗳️ urna eleitoral cedula eleicao votar voto
    ✏️ lapis
    ✒️ ponta caneta tinteiro preto tinta
    🖋️ caneta tinteiro destro
    🖊️ caneta esferografica tinteiro
    🖌️ pincel pintando pintar
    🖍️ giz cera desenho vermelho
    📝 memorando anotacoes caderno comunicacao lapis notas
    💼 maleta mala pasta
    📁 pasta arquivos arquivo
    📂 pasta arquivos aberta abrir arquivo
    🗂️ divisores pastas arquivo divisor indice organizador pasta
    📅 calendario data datas
    📆 calendario folhas destacaveis data destacavel dia folha paginas varias
    🗒️ bloco espiral caderno
    🗓️ calendario espiral bloco data
    📇 indice cartoes
    📈 grafico subindo crescimento diagrama tendencia
    📉 grafico caindo diagrama tendencia negativa
    📊 grafico barras barra diagrama
    📋 prancheta anotacoes
    📌 tacha alfinete
    📍 tacha redonda alfinete localizacao mapa
    📎 clipe papel
    🖇️ clipes papel conectados clipe
    📏 regua reta
    📐 regua triangular angulo geometria matematica triangulo
    ✂️ tesoura aberta cortar ferramenta
    🗃️ caixa arquivos arquivo cartao documentos ficheiro
    🗄️ gavetas escritorio arquivo gabinete
    🗑️ lixeira cesto lixo
    🔒 cadeado fechado trancado
    🔓 cadeado aberto destrancado
    🔏 cadeado caneta privacidade privado tinteiro
    🔐 cadeado fechado chave seguro trancado
    🔑 chave senha trancado trancar
    🗝️ chave antiga fechadura
    🔨 martelo construcao ferramenta martelada reparo
    🪓 machado cortar madeira partir
    ⛏️ picareta ferramenta mineracao
    ⚒️ martelo picareta ferramenta geologia
    🛠️ martelo chave inglesa ferramenta
    🗡️ adaga arma faca
    ⚔️ espadas cruzadas arma batalha guerra
    💣 bomba emocao engracado explosao explosivo perigo
    🪃 bumerangue aborigene arma australia rebote repercussao
    🏹 arco flecha arma sagitario zodiaco
    🛡️ escudo arma
    🪚 serrote carpinteiro cortar ferramenta madeira serra serrar
    🔧 chave inglesa ferramenta obra reforma
    🪛 chave fenda ferramenta
    🔩 porca parafuso construcao ferramenta
    ⚙️ engrenagem ferramenta
    🗜️ bracadeira compressao ferramenta morsa torno
    ⚖️ balanca ferramenta justica libra peso zodiaco
    🦯 bengala cegos acessibilidade cega cego cegueira deficiente visual
    🔗 link aneis corrente dois simbolo vinculo
    ⛓️‍💥 corrente quebrada algema liberdade quebrando quebrar
    ⛓️ correntes corrente metal
    🪝 gancho atracao venda bandido curva pegar prender
    🧰 caixa ferramentas ferramenta mecanico vermelha
    🧲 ima atracao ferradura magnetico positivo negativo
    🪜 escada degrau mao subir
    🪏 pa buraco cavar pazinha
    ⚗️ alambique ferramenta quimica
    🧪 tubo ensaio ciencia experiencia experimento laboratorio quimica quimico
    🧫 placa petri bacteria biologia biologista biologo ciencia cultura laboratorio
    🧬 dna biologista biologo codigo evolucao gene genetica genetico vida
    🔬 microscopio ciencia ferramenta microscopico
    🔭 telescopio ciencia ferramenta
    📡 antena parabolica comunicacao satelite
    💉 seringa agulha injecao medico remedio vacina vacinacao
    🩸 gota sangue doacao medicina menstruacao sangrar
    💊 comprimido capsula medicina medico pilula remedio
    🩹 atadura adesiva bandaid bandeide curativo
    🩼 muleta ajuda bastao bengala deficiencia desculpa lesao machucar mobilidade
    🩺 estetoscopio coracao medica medicina medico tum
    🩻 raio x doutor esqueleto medico ossos radiografia
    🚪 porta fechada
    🛗 elevador acessibilidade descer elevar subir
    🪞 espelho especulo maquiagem refletor reflexao reflexo
    🪟 janela abertura ar fresco quadro transparente vidro vista
    🛏️ cama dormir hotel sono
    🛋️ sofa luminaria hotel lampada
    🪑 cadeira assento sentar
    🚽 vaso sanitario banheiro patente privada toalete
    🪠 desentupidor banheiro coco encanador fezes sanitario succao vaso
    🚿 chuveiro agua banho ducha
    🛁 banheira banho
    🪤 ratoeira armadilha atrair isca prender queijo
    🪒 lamina afiada afiado barbeador barbear depilar gilete raspar
    🧴 frasco locao condicionador creme hidratante protetor shampoo solar xampu
    🧷 alfinete seguranca fralda punk rock
    🧹 vassoura bruxa limpar limpeza varrer
    🧺 cesta agricola agricultura lavanderia lavoura piquenique roupa suja
    🧻 rolo papel higienico toalha
    🪣 balde baldinho barril
    🧼 sabonete banho barra espuma limpar limpeza saboneteira
    🫧 bolhas agua aquatica aquatico arroto bolha embaixo d flutuar limpo perolas sabao
    🪥 escova dentes banheiro dental higiene limpeza
    🧽 esponja absorcao absorvente encharcar limpeza porosa poroso
    🧯 extintor incendio apagar extinguir fogo
    🛒 carrinho compras mercado supermercado
    🚬 cigarro permitido fumar fumante fumo simbolo
    ⚰️ caixao funerario funeral morte velorio
    🪦 lapide cemiterio descanse paz morto rip sepultura tumba tumulo
    ⚱️ urna funeraria cinzas funeral morte
    🧿 olho grego amuleto conta mau olhado micanga nazar talisma
    🪬 hamsa amuleto fatima guia mao maria miriam palma protecao sorte
    🗿 moai estatua moyai rosto
    🪧 placa aviso cartaz demonstracao letreiro piquete protesto sinal
    🪪 cartao identificacao carta carteira cracha credenciais documento habilitacao identidade licenca motorista rg seguranca
    ❤️ coracao vermelho amor s2
    🩷 coracao rosa adoravel adorei amo voce amor curtir emocao especial fofo gostar gostei te
    🧡 coracao laranja emocao s2
    💛 coracao amarelo amor emocao love s2
    💚 coracao verde emocao s2
    💙 coracao azul emocao s2
    🩵 coracao azul claro adorar adorei amo voce amor emocao especial fofo gostar gostei te
    💜 coracao roxo lilas emocao s2
    🖤 coracao preto negro s2
    🩶 coracao cinza adorar adorei amo voce amor emocao especial gostar gostei te
    🤍 coracao branco s2
    🤎 coracao marrom s2
    💔 coracao partido amorosa decepcao desilusao emocao quebrado rompimento s2 sofrendo sofrimento triste
    ❤️‍🔥 coracao chamas amor sagrado fogo luxuria
    ❤️‍🩹 coracao remendado bem bom curando mais saudavel melhorando recuperacao
    ❣️ exclamacao coracao amor pontuacao s2 sinal
    💕 dois coracoes amor aniversario casal coracao emocao s2
    💞 coracoes girando adoravel amor bonitinho coracao emocao s2
    💓 coracao pulsante amor batendo emocao s2
    💗 coracao crescendo amor animado batendo emocao nervosismo s2
    💖 coracao brilhante amor emocao emocionante s2
    💘 coracao flecha amor cupido emocao flechado paixao romance s2
    💝 coracao fita amor aniversario dia namorados presente s2
    💟 coracao decorativo amor decoracao roxo s2 selo
    💌 carta amor coracao correspondencia romance
    💋 marca beijo labios romance
    💯 cem pontos 100 certamente certeza conte comigo sem duvida top total
    💢 simbolo raiva emocao engracado
    💥 colisao emocao engracado explosao simbolo
    💫 zonzo brilhante emocao engracado estrelas olhando
    💦 pingos suor borrifo emocao engracado splash
    💨 rapidez correr corrida emocao engracado fugir
    🕳️ buraco chao
    💬 balao dialogo conversa engracado
    👁️‍🗨️ olho balao dialogo testemunha
    🗨️ balao dialogo esquerda azul conversa
    🗯️ balao raiva direita briga conversa dialogo discurso discussao energico furioso irado
    💭 balao pensamento engracado ideia invencao inventando pensando
    💤 zzz boa noite cansada cansado sono dormindo dormir emocao engracado roncando
    🏧 simbolo caixa automatico atm banco dinheiro eletronico grana saque
    🚮 simbolo lixeira coloque lixo lata
    🚰 agua potavel beber simbolo torneira
    ♿ simbolo cadeira rodas acesso sinal
    🚹 banheiro masculino homem lavatorio simbolo toalete wc
    🚺 banheiro feminino lavabo lavatorio mulher simbolo toalete wc
    🚻 banheiro lavabo sanitario simbolo toalete
    🚼 simbolo bebe fralda fraldario trocar
    🚾 wc latrina lavabo privada toalete vaso sanitario
    🛂 controle passaportes passaporte
    🛃 alfandega aduana aduaneira bens federal impostos receita
    🛄 restituicao bagagem aeroporto area bagagens esteira ferias mala recolhimento viagem
    🛅 deposito bagagem esquecida malas servico
    ⚠️ aviso atencao cuidado sinal
    🚸 criancas atravessando crianca pedestre simbolo trafego
    ⛔ entrada proibida entre nao placa proibido sinal transito
    🚫 proibido entrada nao proibida simbolo sinal
    🚳 proibido andar bicicleta nao permitidas sem
    🚭 proibido fumar cigarro nao permitido simbolo
    🚯 proibido jogar lixo chao nao jogue simbolo
    🚱 agua nao potavel consumo impropria proibido seco sem
    🚷 proibida passagem pedestres nao pedestre permitidos proibido
    📵 proibido uso telefone celular cel nao permitidos sem smartphone
    🔞 proibido menores 18 anos dezoito idade menor restricao
    ☢️ radioativo perigo radiacao radiativo simbolo sinal
    ☣️ risco biologico ciencia perigo residuos biologicos
    ⬆️ seta cima cardinal direcao norte
    ↗️ seta cima direita diagonal direcao flecha intercardinal nordeste superior
    ➡️ seta direita direcao flecha leste
    ↘️ seta baixo direita diagonal direcao flecha inferior intercardinal sudeste
    ⬇️ seta baixo abaixo cardinal direcao embaixo flecha sul
    ↙️ seta baixo esquerda diagonal direcao flecha inferior intercardinal sudoeste
    ⬅️ seta esquerda atras direcao flecha oeste voltar
    ↖️ seta cima esquerda diagonal superior direcao flecha intercardinal noroeste
    ↕️ seta cima baixo flecha vertical
    ↔️ seta esquerda direita flecha horizontal lados
    ↩️ seta curva direita esquerda flecha retorno voltar
    ↪️ seta curva esquerda direita flecha retorno voltar
    ⤴️ seta direita curvada cima curva flecha baixo
    ⤵️ seta direita curvada baixo curva embaixo flecha cima
    🔃 setas verticais sentido horario flechas recarregar seta vertical simbolo
    🔄 botao setas sentido anti horario atualizar seta
    🔙 seta back flecha esquerda voltar
    🔚 seta end fim esquerda final ir
    🔛 seta on flecha marca
    🔜 seta soon direita breve flecha simbolo
    🔝 seta top cima simbolo
    🛐 local culto sagrado oracao religiao reza
    ⚛️ simbolo atomo ateismo ateu
    🕉️ om hindu religiao
    ✡️ estrela davi judaico judeu religiao
    ☸️ roda dharma budista religiao
    ☯️ yin yang religiao tao taoista taoistas
    ✝️ cruz latina cristao religiao
    ☦️ cruz ortodoxa cristao religiao
    ☪️ estrela lua crescente isla muculmano religiao simbolo
    ☮️ simbolo paz
    🕎 menora candelabro judeu castical judaismo memorah religiao
    🔯 estrela seis pontas adivinhacao destino
    🪯 khanda deg tegh fateh fe khalsa religiao sikh sikhismo siquismo
    ♈ signo aries carneiro zodiaco
    ♉ signo touro boi zodiaco
    ♊ signo gemeos zodiaco
    ♋ signo cancer caranguejo zodiaco
    ♌ signo leao zodiaco
    ♍ signo virgem zodiaco
    ♎ signo libra balanca justica virgem zodiaco
    ♏ signo escorpiao zodiaco
    ♐ signo sagitario arqueiro zodiaco
    ♑ signo capricornio cabra zodiaco
    ♒ signo aquario agua zodiaco
    ♓ signo peixes zodiaco
    ⛎ signo ofiuco cobra ophiuchus serpente zodiaco
    🔀 botao musicas aleatorias cruzadas flechas seta setas direcao direita
    🔁 botao repetir flechas horario sentido seta setas
    🔂 botao repetir unica faixa horario numero 1 vez sentido seta setas
    ▶️ botao reproduzir direita play seta triangulo
    ⏩ botao avancar direita dupla flechas passar frente rapido seta
    ⏭️ botao proxima faixa avancar flechas duplas passar frente cena seta dupla direita
    ⏯️ botao reproduzir ou pausar direita pause play seta triangulo
    ◀️ botao voltar esquerda seta triangulo
    ⏪ botao retroceder dupla esquerda seta tras voltar
    ⏮️ botao faixa anterior cena flechas esquerda seta dupla setas triangulo ultima voltar
    🔼 botao apontando cima acima triangulo seta vermelho
    ⏫ botao avanco cima dupla flechas seta
    🔽 botao apontando baixo triangulo seta vermelho
    ⏬ botao avanco baixo flechas retroceder rapido seta dupla
    ⏸️ botao pausar barra dupla pausado pause vertical
    ⏹️ botao parar quadrado stop
    ⏺️ botao gravar circulo
    ⏏️ botao ejetar
    🎦 cinema entretenimento filme simbolo
    🔅 botao diminuir brilho escurecer simbolo reduzir
    🔆 botao aumentar brilho simbolo
    📶 barras sinal antena celular conexao forca internet sinais telefonia movel telefone
    🛜 sem fio banda larga computador conectividade internet ponto acesso rede roteador smartphone wi fi wifi wireless
    📳 modo vibratorio cel celular smartphone telefone vibracao
    📴 telefone celular desligado desligue smartphone
    ♀️ simbolo feminino mulher
    ♂️ simbolo masculino homem
    ⚧️ simbolo transgenero
    ✖️ sinal multiplicacao cancelar multiplicar x preto
    ➕ simbolo adicao cruz mais matematica sinal maior somar
    ➖ simbolo subtracao diminuir matematica menos sinal travessao
    ➗ simbolo divisao dividir matematica sinal grande
    🟰 sinal igual conta iguais igualdade matematica resposta resultado
    ♾️ infinito eternidade ilimitado universal
    ‼️ dupla exclamacao explosao ponto duplo pontuacao
    ⁉️ exclamacao interrogacao pergunta pontuacao sinal
    ❓ ponto interrogacao vermelho pergunta pontuacao sinal
    ❔ ponto interrogacao branco delineado pergunta pontuacao sinal
    ❕ ponto exclamacao branco delineado mark pontuacao sinal
    ❗ ponto exclamacao vermelho pontuacao
    〰️ travessao ondulado onda pontuacao
    💱 cambio moeda banco dinheiro
    💲 cifrao dinheiro dolar grana moeda simbolo negrito
    ⚕️ simbolo medicina bastao asclepio esculapio
    ♻️ simbolo reciclagem reclicar solido universal sinal
    ⚜️ flor lis cavaleiros simbolo
    🔱 emblema tridente ancora ferramenta navio simbolo
    📛 cracha identificacao nome
    🔰 simbolo japones principiante folha verde amarela iniciante amarelo
    ⭕ circulo grande oco aro vermelho vazio
    ✅ marca selecao branca botao check completo feito verificacao grande verificado
    ☑️ caixa selecao marcada tique check feito marca verificacao cinza
    ✔️ marca selecao check feito verificacao simples marcar selecionar
    ❌ xis cancelar multiplicacao multiplicar vermelho x
    ❎ botao xis x caixa marcado multiplicar quadrado verde
    ➰ laco encaracolado loop onda ondulado volta
    ➿ loop encaracolado duas vezes duplo encaradolado onda ondulado
    〽️ sinal japones indicando inicio musica canto simbolo
    ✳️ asterisco oito pontas estrela
    ✴️ estrela oito pontas
    ❇️ faisca cruz
    ©️ simbolo copyright direitos autorais
    ®️ simbolo registrado marca registrada r
    ™️ simbolo marca registrada tm
    🫟 respingo mancha pingo tinta
    #️⃣ tecla
    *️⃣ tecla
    0️⃣ tecla 0 zero
    1️⃣ tecla 1
    2️⃣ tecla 2 dois
    3️⃣ tecla 3 tres
    4️⃣ tecla 4 quatro
    5️⃣ tecla 5 cinco
    6️⃣ tecla 6 seis
    7️⃣ tecla 7 sete
    8️⃣ tecla 8 oito
    9️⃣ tecla 9 nove
    🔟 tecla 10
    🔠 letras latinas maiusculas abcd caracteres latinos maiusculos digitacao inserir
    🔡 letras latinas minusculas abcd caracteres latinos minusculos digitacao latino
    🔢 numeros 1234 digitacao inserir
    🔣 simbolos digitacao inserir
    🔤 letras latinas abc alfabeto digitacao ingles inserir latino
    🅰️ botao tipo sanguineo sangue
    🆎 botao ab tipo sanguineo sangue
    🅱️ botao b tipo sanguineo sangue
    🆑 botao cl limpar simbolo
    🆒 botao cool legal simbolo
    🆓 botao free gratis gratuito simbolo
    ℹ️ informacoes i informacao simbolo
    🆔 botao id identidade simbolo
    Ⓜ️ circulo letra m
    🆕 botao new novo simbolo
    🆖 botao ng simbolo
    🅾️ botao tipo sanguineo sangue
    🆗 botao ok sim simbolo
    🅿️ botao p estacionamento estacionar garagem carros
    🆘 botao sos ajuda simbolo socorro
    🆙 botao up cima simbolo
    🆚 botao vs simbolo versus
    🈁 botao japones aqui alfabeto katakana koko
    🈂️ botao japones taxa servico alfabeto katakana katanaka sa
    🈷️ botao japones quantidade mensal alfabeto ideografico ideograma valor
    🈶 botao japones nao gratuito alfabeto ideografico ideograma
    🈯 botao japones reservado alfabeto ideografico ideograma
    🉐 botao japones barganha alfabeto ideografico ideograma pechincha
    🈹 botao japones desconto alfabeto ideografico ideograma
    🈚 botao japones gratuito alfabeto graca gratis ideografico ideograma sem custo
    🈲 botao japones proibido alfabeto ideografico quadrado proibir ideograma
    🉑 botao japones aceitavel aceitar alfabeto chines ideografico circular ideograma
    🈸 botao japones aplicacao alfabeto aplicar chines ideografico quadrado ideograma
    🈴 botao japones nota minima alfabeto chines ideografico quadrado juntos ideograma
    🈳 botao japones vago alfabeto ideografico ideograma vaga vazio
    ㊗️ botao japones parabens alfabeto ideografico circular ideograma janones
    ㊙️ botao japones segredo alfabeto ideografico circular ideograma
    🈺 botao japones aberto negocios chines ideografico quadrado operando ideograma
    🈵 botao japones sem vagas alfabeto completude ideografico quadrado ideograma
    🔴 circulo vermelho bola vermelha grande geometrico
    🟠 circulo laranja
    🟡 circulo amarelo
    🟢 circulo verde
    🔵 circulo azul bolinha grande geometrico
    🟣 circulo roxo
    🟤 circulo marrom
    ⚫ circulo preto geometrico
    ⚪ circulo branco geometrico
    🟥 quadrado vermelho
    🟧 quadrado laranja
    🟨 quadrado amarelo
    🟩 quadrado verde
    🟦 quadrado azul anil
    🟪 quadrado roxo purpura
    🟫 quadrado marrom
    ⬛ quadrado preto grande geometrico
    ⬜ quadrado branco grande geometrico
    ◼️ quadrado preto medio geometrico
    ◻️ quadrado branco medio geometrico
    ◾ quadrado preto medio menor geometrico
    ◽ quadrado branco medio menor geometrico
    ▪️ quadrado preto pequeno geometrico
    ▫️ quadrado branco pequeno geometrico
    🔶 losango laranja grande cor diamante geometrico
    🔷 losango azul grande balao diamante geometrico
    🔸 losango laranja pequeno cor diamante geometrico
    🔹 losango azul pequeno diamante geometrico
    🔺 triangulo vermelho cima geometrico apontando
    🔻 triangulo vermelho baixo geometrico apontando
    💠 diamante ponto comico dentro formato geometrico
    🔘 botao opcao geometrico radio
    🔳 botao quadrado branco preto
    🔲 botao quadrado preto branco geometrico
    🏁 bandeira quadriculada chegada corrida esporte vitoria
    🚩 bandeira triangular informacoes localizacao poste vermelha vermelho
    🎌 bandeiras cruzadas bandeira comemoracao cruzar japao japones
    🏴 bandeira preta tremulando
    🏳️ bandeira branca paz tremulando
    🏳️‍🌈 bandeira arco iris bissexual gay lesbica lgbt lgbtq lgbtqia orgulho transexual transgenero travesti
    🏳️‍⚧️ bandeira transgenero azul claro branco rosa
    🏴‍☠️ bandeira pirata caveira osso saque tesouro
    🇦🇨 bandeira ilha ascensao
    🇦🇩 bandeira andorra
    🇦🇪 bandeira emirados arabes unidos
    🇦🇫 bandeira afeganistao
    🇦🇬 bandeira antigua barbuda
    🇦🇮 bandeira anguila
    🇦🇱 bandeira albania
    🇦🇲 bandeira armenia
    🇦🇴 bandeira angola
    🇦🇶 bandeira antartida
    🇦🇷 bandeira argentina
    🇦🇸 bandeira samoa americana
    🇦🇹 bandeira austria
    🇦🇺 bandeira australia
    🇦🇼 bandeira aruba
    🇦🇽 bandeira ilhas aland
    🇦🇿 bandeira azerbaijao
    🇧🇦 bandeira bosnia herzegovina
    🇧🇧 bandeira barbados
    🇧🇩 bandeira bangladesh
    🇧🇪 bandeira belgica
    🇧🇫 bandeira burquina faso
    🇧🇬 bandeira bulgaria
    🇧🇭 bandeira barein
    🇧🇮 bandeira burundi
    🇧🇯 bandeira benin
    🇧🇱 bandeira sao bartolomeu
    🇧🇲 bandeira bermudas
    🇧🇳 bandeira brunei
    🇧🇴 bandeira bolivia
    🇧🇶 bandeira paises baixos caribenhos
    🇧🇷 bandeira brasil
    🇧🇸 bandeira bahamas
    🇧🇹 bandeira butao
    🇧🇻 bandeira ilha bouvet
    🇧🇼 bandeira botsuana
    🇧🇾 bandeira bielorrussia
    🇧🇿 bandeira belize
    🇨🇦 bandeira canada
    🇨🇨 bandeira ilhas cocos keeling
    🇨🇩 bandeira congo kinshasa
    🇨🇫 bandeira republica centro africana
    🇨🇬 bandeira republica congo
    🇨🇭 bandeira suica
    🇨🇮 bandeira costa marfim
    🇨🇰 bandeira ilhas cook
    🇨🇱 bandeira chile
    🇨🇲 bandeira camaroes
    🇨🇳 bandeira china
    🇨🇴 bandeira colombia
    🇨🇵 bandeira ilha clipperton
    🇨🇶 bandeira sark
    🇨🇷 bandeira costa rica
    🇨🇺 bandeira cuba
    🇨🇻 bandeira cabo verde
    🇨🇼 bandeira curacao
    🇨🇽 bandeira ilha christmas
    🇨🇾 bandeira chipre
    🇨🇿 bandeira tchequia
    🇩🇪 bandeira alemanha
    🇩🇬 bandeira diego garcia
    🇩🇯 bandeira djibuti
    🇩🇰 bandeira dinamarca
    🇩🇲 bandeira dominica
    🇩🇴 bandeira republica dominicana
    🇩🇿 bandeira argelia
    🇪🇦 bandeira ceuta melilla
    🇪🇨 bandeira equador
    🇪🇪 bandeira estonia
    🇪🇬 bandeira egito
    🇪🇭 bandeira saara ocidental
    🇪🇷 bandeira eritreia
    🇪🇸 bandeira espanha
    🇪🇹 bandeira etiopia
    🇪🇺 bandeira uniao europeia
    🇫🇮 bandeira finlandia
    🇫🇯 bandeira fiji
    🇫🇰 bandeira ilhas malvinas
    🇫🇲 bandeira micronesia
    🇫🇴 bandeira ilhas faroe
    🇫🇷 bandeira franca
    🇬🇦 bandeira gabao
    🇬🇧 bandeira reino unido
    🇬🇩 bandeira granada
    🇬🇪 bandeira georgia
    🇬🇫 bandeira guiana francesa
    🇬🇬 bandeira guernsey
    🇬🇭 bandeira gana
    🇬🇮 bandeira gibraltar
    🇬🇱 bandeira groenlandia
    🇬🇲 bandeira gambia
    🇬🇳 bandeira guine
    🇬🇵 bandeira guadalupe
    🇬🇶 bandeira guine equatorial
    🇬🇷 bandeira grecia
    🇬🇸 bandeira ilhas georgia sul sandwich
    🇬🇹 bandeira guatemala
    🇬🇺 bandeira guam
    🇬🇼 bandeira guine bissau
    🇬🇾 bandeira guiana
    🇭🇰 bandeira hong kong rae china
    🇭🇲 bandeira ilhas heard mcdonald
    🇭🇳 bandeira honduras
    🇭🇷 bandeira croacia
    🇭🇹 bandeira haiti
    🇭🇺 bandeira hungria
    🇮🇨 bandeira ilhas canarias
    🇮🇩 bandeira indonesia
    🇮🇪 bandeira irlanda
    🇮🇱 bandeira israel
    🇮🇲 bandeira ilha man
    🇮🇳 bandeira india
    🇮🇴 bandeira territorio britanico oceano indico
    🇮🇶 bandeira iraque
    🇮🇷 bandeira ira
    🇮🇸 bandeira islandia
    🇮🇹 bandeira italia
    🇯🇪 bandeira jersey
    🇯🇲 bandeira jamaica
    🇯🇴 bandeira jordania
    🇯🇵 bandeira japao
    🇰🇪 bandeira quenia
    🇰🇬 bandeira quirguistao
    🇰🇭 bandeira camboja
    🇰🇮 bandeira quiribati
    🇰🇲 bandeira comores
    🇰🇳 bandeira sao cristovao nevis
    🇰🇵 bandeira coreia norte
    🇰🇷 bandeira coreia sul
    🇰🇼 bandeira kuwait
    🇰🇾 bandeira ilhas cayman
    🇰🇿 bandeira cazaquistao
    🇱🇦 bandeira laos
    🇱🇧 bandeira libano
    🇱🇨 bandeira santa lucia
    🇱🇮 bandeira liechtenstein
    🇱🇰 bandeira sri lanka
    🇱🇷 bandeira liberia
    🇱🇸 bandeira lesoto
    🇱🇹 bandeira lituania
    🇱🇺 bandeira luxemburgo
    🇱🇻 bandeira letonia
    🇱🇾 bandeira libia
    🇲🇦 bandeira marrocos
    🇲🇨 bandeira monaco
    🇲🇩 bandeira moldavia
    🇲🇪 bandeira montenegro
    🇲🇫 bandeira sao martinho
    🇲🇬 bandeira madagascar
    🇲🇭 bandeira ilhas marshall
    🇲🇰 bandeira macedonia norte
    🇲🇱 bandeira mali
    🇲🇲 bandeira mianmar birmania
    🇲🇳 bandeira mongolia
    🇲🇴 bandeira macau rae china
    🇲🇵 bandeira ilhas marianas norte
    🇲🇶 bandeira martinica
    🇲🇷 bandeira mauritania
    🇲🇸 bandeira montserrat
    🇲🇹 bandeira malta
    🇲🇺 bandeira mauricio
    🇲🇻 bandeira maldivas
    🇲🇼 bandeira malaui
    🇲🇽 bandeira mexico
    🇲🇾 bandeira malasia
    🇲🇿 bandeira mocambique
    🇳🇦 bandeira namibia
    🇳🇨 bandeira nova caledonia
    🇳🇪 bandeira niger
    🇳🇫 bandeira ilha norfolk
    🇳🇬 bandeira nigeria
    🇳🇮 bandeira nicaragua
    🇳🇱 bandeira paises baixos
    🇳🇴 bandeira noruega
    🇳🇵 bandeira nepal
    🇳🇷 bandeira nauru
    🇳🇺 bandeira niue
    🇳🇿 bandeira nova zelandia
    🇴🇲 bandeira oma
    🇵🇦 bandeira panama
    🇵🇪 bandeira peru
    🇵🇫 bandeira polinesia francesa
    🇵🇬 bandeira papua nova guine
    🇵🇭 bandeira filipinas
    🇵🇰 bandeira paquistao
    🇵🇱 bandeira polonia
    🇵🇲 bandeira sao pedro miquelao
    🇵🇳 bandeira ilhas pitcairn
    🇵🇷 bandeira porto rico
    🇵🇸 bandeira territorios palestinos
    🇵🇹 bandeira portugal
    🇵🇼 bandeira palau
    🇵🇾 bandeira paraguai
    🇶🇦 bandeira catar
    🇷🇪 bandeira reuniao
    🇷🇴 bandeira romenia
    🇷🇸 bandeira servia
    🇷🇺 bandeira russia
    🇷🇼 bandeira ruanda
    🇸🇦 bandeira arabia saudita
    🇸🇧 bandeira ilhas salomao
    🇸🇨 bandeira seicheles
    🇸🇩 bandeira sudao
    🇸🇪 bandeira suecia
    🇸🇬 bandeira singapura
    🇸🇭 bandeira santa helena
    🇸🇮 bandeira eslovenia
    🇸🇯 bandeira svalbard jan mayen
    🇸🇰 bandeira eslovaquia
    🇸🇱 bandeira serra leoa
    🇸🇲 bandeira san marino
    🇸🇳 bandeira senegal
    🇸🇴 bandeira somalia
    🇸🇷 bandeira suriname
    🇸🇸 bandeira sudao sul
    🇸🇹 bandeira sao tome principe
    🇸🇻 bandeira el salvador
    🇸🇽 bandeira sint maarten
    🇸🇾 bandeira siria
    🇸🇿 bandeira essuatini
    🇹🇦 bandeira tristao cunha
    🇹🇨 bandeira ilhas turcas caicos
    🇹🇩 bandeira chade
    🇹🇫 bandeira territorios franceses sul
    🇹🇬 bandeira togo
    🇹🇭 bandeira tailandia
    🇹🇯 bandeira tadjiquistao
    🇹🇰 bandeira tokelau
    🇹🇱 bandeira timor leste
    🇹🇲 bandeira turcomenistao
    🇹🇳 bandeira tunisia
    🇹🇴 bandeira tonga
    🇹🇷 bandeira turquia
    🇹🇹 bandeira trinidad tobago
    🇹🇻 bandeira tuvalu
    🇹🇼 bandeira taiwan
    🇹🇿 bandeira tanzania
    🇺🇦 bandeira ucrania
    🇺🇬 bandeira uganda
    🇺🇲 bandeira ilhas menores distantes eua
    🇺🇳 bandeira nacoes unidas
    🇺🇸 bandeira estados unidos
    🇺🇾 bandeira uruguai
    🇺🇿 bandeira uzbequistao
    🇻🇦 bandeira cidade vaticano
    🇻🇨 bandeira sao vicente granadinas
    🇻🇪 bandeira venezuela
    🇻🇬 bandeira ilhas virgens britanicas
    🇻🇮 bandeira ilhas virgens americanas
    🇻🇳 bandeira vietna
    🇻🇺 bandeira vanuatu
    🇼🇫 bandeira wallis futuna
    🇼🇸 bandeira samoa
    🇽🇰 bandeira kosovo
    🇾🇪 bandeira iemen
    🇾🇹 bandeira mayotte
    🇿🇦 bandeira africa sul
    🇿🇲 bandeira zambia
    🇿🇼 bandeira zimbabue
    🏴󠁧󠁢󠁥󠁮󠁧󠁿 bandeira inglaterra
    🏴󠁧󠁢󠁳󠁣󠁴󠁿 bandeira escocia
    🏴󠁧󠁢󠁷󠁬󠁳󠁿 bandeira pais gales
    """
}
