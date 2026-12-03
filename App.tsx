import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, BackHandler, Image, KeyboardAvoidingView, Linking, Platform,
  Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { recognizeText } from 'expo-ocr-kit';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { checkTicket, type BoardVerdict } from './src/api';
import { detectGame, extractBoards, formatTicket, games, isPowerBall, type Game } from './src/tickets';
import { TicketArt } from './src/TicketArt';

type Screen = 'home' | 'scan' | 'review' | 'results';

function Button({ label, onPress, disabled, secondary }: {
  label: string; onPress: () => void; disabled?: boolean; secondary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary,
        (pressed || disabled) && styles.dim]}>
      <Text style={[styles.buttonText, secondary && styles.white]}>{label}</Text>
    </Pressable>
  );
}

function BallRow({ value, highlighted }: { value: string; highlighted?: string }) {
  const sections = value.split('+');
  const matches = highlighted?.split('+').map(part => part.match(/\d+/g)?.map(Number) ?? []);
  return (
    <View style={styles.balls}>
      {sections.flatMap((section, group) => (section.match(/\d+/g) ?? []).map((number, index) => (
        <View key={`${group}-${index}`} style={[styles.ball, group > 0 && styles.bonus,
          matches?.[group]?.includes(Number(number)) && styles.matched]}>
          <Text style={styles.ballText}>{number.padStart(2, '0')}</Text>
        </View>
      )))}
    </View>
  );
}

function LottoLens() {
  const [screen, setScreen] = useState<Screen>('home');
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [game, setGame] = useState<Game>();
  const [input, setInput] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [verdicts, setVerdicts] = useState<BoardVerdict[]>([]);
  const operation = useRef(false);
  const camera = useRef<CameraView>(null);

  const openScanner = () => {
    setReady(false);
    setCameraFailed(false);
    setTorch(false);
    setError('');
    setScreen('scan');
  };

  const start = () => {
    setGame(undefined);
    setInput('');
    setPhoto(undefined);
    openScanner();
  };

  const goBack = () => {
    if (operation.current) return;
    setError('');
    if (screen === 'scan') setScreen('home');
    if (screen === 'review') openScanner();
    if (screen === 'results') setScreen('review');
  };

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home') return false;
      goBack();
      return true;
    });
    return () => listener.remove();
  }, [screen]);

  useEffect(() => {
    if (screen !== 'scan') return;
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') void getPermission().catch(() => {});
    });
    return () => listener.remove();
  }, [screen, getPermission]);

  async function run(label: string, fallback: string, action: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(label);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error && cause.message && label === 'Checking latest draw…'
        ? cause.message : fallback);
    } finally {
      operation.current = false;
      setBusy('');
    }
  }

  async function readPhoto(uri: string) {
    const { text } = await recognizeText(uri);
    const detected = detectGame(text);
    const boards = extractBoards(text).filter(board => !detected ||
      (board.match(/\d+/g)?.length === (detected === 'daily-lotto' ? 5 : 6)));
    setPhoto(uri);
    setGame(detected ?? game);
    setInput(boards.join('\n'));
    setScreen('review');
    if (!boards.length) setError('No complete boards found. Enter the numbers below or scan again.');
  }

  function capture() {
    void run('Reading ticket…', 'Could not read the photo. Try again in brighter light.', async () => {
      if (!ready || !camera.current) return;
      const image = await camera.current.takePictureAsync({ quality: 0.9 });
      if (!image?.uri) throw new Error('No image captured.');
      await readPhoto(image.uri);
    });
  }

  function importPhoto() {
    void run('Reading ticket…', 'Could not read that photo. Try another image or enter the numbers.', async () => {
      const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (!result.canceled) await readPhoto(result.assets[0].uri);
    });
  }

  function submit() {
    if (!game) {
      setError('Select the game printed on your ticket.');
      return;
    }
    void run('Checking latest draw…', 'Could not check this ticket.', async () => {
      const body = formatTicket(input, game);
      const results = await checkTicket(process.env.EXPO_PUBLIC_LOTTO_API_URL, game, body);
      setVerdicts(results);
      setScreen('results');
    });
  }

  const cameraVisible = permission?.granted && !cameraFailed;
  const gameLabel = games.find(item => item.id === game)?.label;

  return (
    <LinearGradient colors={['#14173D', '#29266A', '#45228A', '#28154F']} locations={[0, 0.42, 0.8, 1]}
      style={styles.frame}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.frame}>
        <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView key={screen} style={styles.frame} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              {screen === 'home' ? <View style={styles.mark}><Text style={styles.markText}>✦</Text></View> :
                <Pressable accessibilityRole="button" accessibilityLabel="Go back" disabled={!!busy}
                  onPress={goBack} style={styles.mark}><Text style={styles.back}>‹</Text></Pressable>}
              <Text style={styles.brand}>Lotto Lens</Text>
            </View>

            {screen === 'home' && <>
              <View style={styles.heroCopy}>
                <Text accessibilityRole="header" style={styles.heroTitle}>Scan your{ '\n' }<Text style={styles.accent}>lotto ticket.</Text></Text>
                <Text style={styles.body}>Read your printed numbers and check each board against the latest draw.</Text>
              </View>
              <TicketArt />
              <Button label="Check Ticket  →" onPress={start} />
              <Text style={styles.homeNote}>Lotto · Lotto Plus 1 · Lotto 5 Max{ '\n' }Daily Lotto · PowerBall · PowerBall Xtra</Text>
            </>}

            {screen === 'scan' && <>
              <Text accessibilityRole="header" style={styles.title}>Scan ticket</Text>
              <Text style={styles.body}>Keep all the number rows in the frame and hold your phone steady.</Text>
              <View style={styles.cameraPanel}>
                {cameraVisible ? <>
                  <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch}
                    onCameraReady={() => setReady(true)} onMountError={() => setCameraFailed(true)} />
                  <View pointerEvents="none" style={styles.guide}>
                    <View style={styles.scanLine} />
                  </View>
                </> : <View style={styles.cameraMessage}>
                  <Text style={styles.cameraIcon}>⌗</Text>
                  <Text style={styles.body}>{cameraFailed ? 'Camera unavailable. Try importing a photo.' : 'Allow camera access to scan a printed ticket.'}</Text>
                </View>}
              </View>
            </>}

            {screen === 'review' && <>
              <Text accessibilityRole="header" style={styles.title}>Review numbers</Text>
              <Text style={styles.body}>Compare every board and the game with your ticket. This check uses the latest available draw.</Text>
              {photo && <Image source={{ uri: photo }} resizeMode="contain" style={styles.photo} accessibilityLabel="Your ticket photo" />}
              <Text style={styles.label}>Game</Text>
              <View style={styles.chips}>
                {games.map(item => <Pressable key={item.id} accessibilityRole="button"
                  accessibilityState={{ selected: item.id === game }} disabled={!!busy}
                  onPress={() => { setGame(item.id); setError(''); }}
                  style={[styles.chip, item.id === game && styles.selectedChip]}>
                  <Text style={[styles.chipText, item.id === game && styles.selectedChipText]}>{item.label}</Text>
                </Pressable>)}
              </View>
              <Text style={styles.label}>Ticket boards</Text>
              <Text style={styles.hint}>{game && isPowerBall(game)
                ? 'One board per line. Put the PowerBall last.'
                : game === 'daily-lotto' ? 'One board per line. Enter five numbers from 1–36.'
                : 'One board per line, with spaces or commas between numbers.'}</Text>
              <TextInput accessibilityLabel="Ticket board numbers" style={styles.input}
                editable={!busy} value={input} onChangeText={value => { setInput(value); setError(''); }}
                placeholder={game === 'daily-lotto' ? '07 08 12 28 35' : '07 08 28 35 38 51\n06 17 26 33 43 45'} placeholderTextColor="#666184"
                multiline autoCorrect={false} autoCapitalize="none" textAlignVertical="top" />
            </>}

            {screen === 'results' && <>
              <Text accessibilityRole="header" style={styles.title}>Ticket results</Text>
              <Text style={styles.body}>{gameLabel} · Latest available draw</Text>
              <View style={styles.draw}>
                <Text style={styles.cardLabel}>Winning numbers</Text>
                <BallRow value={verdicts[0].winningNumberAndBonus} />
                {verdicts[0].winningNumberAndBonus.includes('+') && <Text style={styles.cardHint}>
                  Last ball is the {game && isPowerBall(game) ? 'PowerBall' : 'bonus ball'}
                </Text>}
              </View>
              {verdicts.map((row, index) => {
                const board = game && isPowerBall(game) ? row.board.replace(/,([^,]+)$/, ' + $1') : row.board;
                const matched = game && isPowerBall(game) ? row.matchedNumbers : row.matchedNumbers.replace(/\+/g, ',');
                return <View key={index} style={styles.paper}>
                  <View style={styles.resultHeader}>
                    <Text style={styles.cardLabel}>Board {index + 1}</Text>
                    <Text style={styles.matchCount}>{row.result}</Text>
                  </View>
                  <BallRow value={board} highlighted={matched} />
                  <View style={styles.perforation} />
                  <Text style={styles.payout}>{row.payout === null ? 'Payout unavailable' :
                    Number(row.payout) === 0 ? 'No payout' : `Payout  R ${Number(row.payout).toFixed(2)}`}</Text>
                </View>;
              })}
              <Button label="Check another ticket" onPress={start} />
            </>}

            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            {!!busy && <View accessibilityLiveRegion="polite" style={styles.loading}>
              <ActivityIndicator color="#DCCBFF" /><Text style={styles.body}>{busy}</Text>
            </View>}

            {screen === 'scan' && <>
              {cameraVisible ? <>
                <Button label="Capture ticket" onPress={capture} disabled={!ready || !!busy} />
                <Button label={torch ? 'Flashlight off' : 'Flashlight on'} secondary disabled={!!busy}
                  onPress={() => setTorch(value => !value)} />
              </> : !cameraFailed && permission && <Button
                label={permission.canAskAgain ? 'Allow camera' : 'Open settings'} disabled={!!busy}
                onPress={() => void run('Opening camera…', 'Could not open camera permissions.', async () => {
                  if (permission.canAskAgain) await requestPermission();
                  else await Linking.openSettings();
                })} />}
              <Button label="Import ticket photo" secondary disabled={!!busy} onPress={importPhoto} />
              <Button label="Enter numbers manually" secondary disabled={!!busy} onPress={() => {
                setError(''); setPhoto(undefined); setInput(''); setScreen('review');
              }} />
            </>}
            {screen === 'review' && <>
              <Button label="Check results  →" onPress={submit} disabled={!!busy} />
              <Button label="Scan again" onPress={openScanner} secondary disabled={!!busy} />
            </>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

export default function App() {
  return <SafeAreaProvider><LottoLens /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 28, gap: 14, width: '100%', maxWidth: 530, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 12 },
  mark: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14,
    backgroundColor: '#FFFFFF14', borderColor: '#FFFFFF29', borderWidth: 1 },
  markText: { color: '#DDCBFF', fontSize: 25 },
  back: { color: '#FFF', fontSize: 32, lineHeight: 34 },
  brand: { color: '#FFF', fontSize: 21, fontWeight: '800', letterSpacing: -0.5 },
  heroCopy: { gap: 12 },
  heroTitle: { fontSize: 52, letterSpacing: -2, fontWeight: '900', color: '#FFF' },
  accent: { color: '#C9ADFF' },
  title: { fontSize: 36, fontWeight: '900', letterSpacing: -1.2, color: '#FFF' },
  body: { fontSize: 16, lineHeight: 23, color: '#E3DDF9' },
  homeNote: { textAlign: 'center', lineHeight: 21, color: '#E0D3F8', paddingTop: 6 },
  button: { minHeight: 54, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14,
    paddingVertical: 11, borderRadius: 17, backgroundColor: '#EEE4FF' },
  buttonText: { color: '#29164F', fontWeight: '800', textAlign: 'center', fontSize: 16 },
  secondary: { backgroundColor: '#FFFFFF12', borderColor: '#FFFFFF3B', borderWidth: 1 },
  white: { color: '#FFF' },
  dim: { opacity: 0.56 },
  cameraPanel: { height: 308, borderRadius: 24, overflow: 'hidden', backgroundColor: '#151531',
    borderWidth: 1, borderColor: '#FFFFFF3B', justifyContent: 'center', alignItems: 'center' },
  cameraMessage: { padding: 24, gap: 8 },
  cameraIcon: { fontSize: 37, color: '#C9ADFF' },
  guide: { width: '86%', height: '68%', borderWidth: 2, borderRadius: 18, borderColor: '#E8DAFF',
    justifyContent: 'center' },
  scanLine: { height: 2, backgroundColor: '#BEA5FFBB' },
  photo: { width: '100%', height: 154, borderRadius: 16, backgroundColor: '#151531' },
  label: { color: '#FFF', fontWeight: '800', fontSize: 17 },
  hint: { color: '#E0D3F8', lineHeight: 19, marginTop: -8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#FFFFFF55', borderRadius: 20, paddingHorizontal: 13, minHeight: 44, justifyContent: 'center' },
  selectedChip: { backgroundColor: '#ECE1FF', borderColor: '#ECE1FF' },
  chipText: { color: '#FFF', fontWeight: '600' },
  selectedChipText: { color: '#29164F' },
  input: { color: '#211B45', backgroundColor: '#F8F5FF', fontSize: 17, minHeight: 112, borderRadius: 16, padding: 14 },
  error: { color: '#FFF1F4', backgroundColor: '#5C234E', overflow: 'hidden', borderRadius: 12, padding: 13, lineHeight: 20 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  draw: { padding: 17, gap: 12, borderRadius: 20, backgroundColor: '#E9DFFF' },
  paper: { padding: 17, gap: 12, borderRadius: 19, backgroundColor: '#F9F7FF' },
  resultHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  cardLabel: { color: '#221940', fontWeight: '900', fontSize: 16 },
  cardHint: { color: '#4A3B6E' },
  balls: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ball: { minWidth: 32, minHeight: 32, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center',
    borderRadius: 24, backgroundColor: '#F3EEFF', borderWidth: 1, borderColor: '#CCC0E9' },
  ballText: { color: '#28204C', fontWeight: '800', fontVariant: ['tabular-nums'] },
  bonus: { backgroundColor: '#E2D0FF' },
  matched: { backgroundColor: '#C5F5DC', borderColor: '#70B99A' },
  matchCount: { color: '#4F3282', fontWeight: '800' },
  perforation: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#CBC1E4' },
  payout: { color: '#28204C', fontWeight: '800' },
});
