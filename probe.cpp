#include <ql/pricingengines/blackcalculator.hpp>
#include <cmath>
#include <iomanip>
#include <iostream>

int main() {
    using namespace QuantLib;
    double s, k, r, q, vol, t;
    int sign;
    while (std::cin >> sign >> s >> k >> r >> q >> vol >> t) {
        BlackCalculator b(sign > 0 ? Option::Call : Option::Put, k,
                          s * std::exp((r-q)*t), vol * std::sqrt(t), std::exp(-r*t));
        for (auto v : {b.value(), b.delta(s), b.deltaForward(), b.gamma(s),
                       b.gammaForward(), b.vega(t), b.rho(t), b.dividendRho(t),
                       b.strikeSensitivity(), b.strikeGamma()})
            std::cout << std::setprecision(17) << v << ' ';
        std::cout << '\n';
    }
}
