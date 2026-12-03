import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

export function TicketArt() {
  return (
    <View style={styles.art} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={['#464683', '#57328B', '#32205D']} style={StyleSheet.absoluteFill} />
      <View style={[styles.orbit, styles.outerOrbit]} />
      <View style={[styles.orbit, styles.innerOrbit]} />
      <Text style={[styles.spark, styles.topSpark]}>✦</Text>
      <Text style={[styles.spark, styles.bottomSpark]}>✧</Text>
      <View style={[styles.ticket, styles.backTicket]} />
      <View style={[styles.ticket, styles.midTicket]} />
      <LinearGradient colors={['#FFFFFF', '#EAE2FC']} style={[styles.ticket, styles.frontTicket]}>
        <View style={styles.ticketHeader}>
          <Text style={styles.ticketTitle}>LOTTO TICKET</Text>
          <Text style={styles.ticketStar}>✦</Text>
        </View>
        <View style={styles.numberRow}>
          {['07', '08', '28', '35', '38', '51'].map(number =>
            <Text key={number} style={styles.number}>{number}</Text>)}
        </View>
        <View style={styles.ticketFooter}>
          <View style={styles.barcode}>
            {[2, 1, 3, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 3, 1, 2, 3, 1].map((width, i) =>
              <View key={i} style={[styles.bar, { width }]} />)}
          </View>
        </View>
      </LinearGradient>
      <LinearGradient colors={['#DBC7FF', '#9465E9', '#512C9A']} style={[styles.ball, styles.rightBall]}>
        <Text style={styles.largeBallText}>08</Text>
      </LinearGradient>
      <LinearGradient colors={['#E7DCFF', '#B48BFF', '#6841B4']} style={[styles.ball, styles.leftBall]}>
        <Text style={styles.smallBallText}>28</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { height: 244, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF33',
    justifyContent: 'center', alignItems: 'center', marginVertical: 5 },
  orbit: { position: 'absolute', borderWidth: 1, borderColor: '#D7C3FF3D', borderRadius: 200,
    transform: [{ rotate: '-26deg' }] },
  outerOrbit: { width: '107%', height: 126 },
  innerOrbit: { width: '87%', height: 91 },
  spark: { position: 'absolute', color: '#E6D6FF' },
  topSpark: { top: 24, left: '13%', fontSize: 26 },
  bottomSpark: { bottom: 28, right: '16%', fontSize: 23 },
  ticket: { position: 'absolute', width: '70%', height: 133, borderRadius: 13 },
  backTicket: { backgroundColor: '#825AC4', transform: [{ translateX: 12 }, { translateY: 12 }, { rotate: '-9deg' }] },
  midTicket: { backgroundColor: '#BAA0E9', transform: [{ translateX: 6 }, { translateY: 6 }, { rotate: '-9deg' }] },
  frontTicket: { transform: [{ rotate: '-9deg' }], paddingHorizontal: 13, paddingTop: 10,
    shadowColor: '#1C104A', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketTitle: { color: '#342366', fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  ticketStar: { color: '#6243A8', fontSize: 17 },
  numberRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  number: { color: '#33235B', fontWeight: '800', fontSize: 13 },
  ticketFooter: { marginTop: 13, paddingTop: 9, borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#9F8DC4' },
  barcode: { height: 21, flexDirection: 'row', gap: 2 },
  bar: { height: '100%', backgroundColor: '#56447C' },
  ball: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: 100,
    borderWidth: 1, borderColor: '#FFFFFF60' },
  rightBall: { width: 61, height: 61, right: '4%', top: 37, transform: [{ rotate: '15deg' }] },
  leftBall: { width: 41, height: 41, left: '9%', bottom: 22, transform: [{ rotate: '-15deg' }] },
  largeBallText: { fontSize: 19, fontWeight: '900', color: '#261344' },
  smallBallText: { fontSize: 13, fontWeight: '900', color: '#261344' },
});
