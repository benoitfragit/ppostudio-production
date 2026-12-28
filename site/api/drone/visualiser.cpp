// The picture of the drone: one class sends the "world" of task.json, the other draws it.
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>

namespace {

using ppokit::view::Canvas;
using ppokit::view::Frame;

constexpr PpokitColor Sky = 0x14171CFFU;
constexpr PpokitColor Wall = 0x8A93A3FFU;
constexpr PpokitColor Target = 0x6BCB77FFU;
constexpr PpokitColor Body = 0x4EA1F2FFU;
constexpr PpokitColor Thrust = 0xF2C14EFFU;
constexpr PpokitColor Text = 0xE6E9EFFFU;

// Sends the five values of "drone" to the viewer. It is the block "watch" of network.json.
class DroneWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("drone_watch", 1);
        manifest.Input("drone", {5});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 30.0, 1.0, 240.0);
        return manifest;
    }

    DroneWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"drone", 5}})
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};

// Draws the last frame received.
class DroneView final
{
public:
    static char const* Name() { return "drone"; }

    explicit DroneView(std::string const& /*config*/) {}

    void Receive(Frame const& frame) { frame_ = frame; }
    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(Sky);
        Frame::Port const* const drone = frame_.Find("drone");
        if (drone == nullptr || drone->values.size() < 5)
        {
            canvas.Text("drone: waiting for a frame", 24.F, 24.F, 22.F, Text);
            return;
        }
        float const x = drone->values[0], z = drone->values[1], side = drone->values[2], lift = drone->values[3];
        float const wind = drone->values[4];

        // The room, 10 metres by 10, and the target in its middle.
        float const room = std::min(canvas.Width(), canvas.Height()) - 110.F;
        float const left = (canvas.Width() - room) / 2.F, top = 70.F, metre = room / 10.F;
        canvas.Rectangle(left, top, room, room, false, Wall);
        canvas.Circle(left + 5.F * metre, top + 5.F * metre, 0.5F * metre, false, Target);

        // The drone, with a flame for each force that the AI asks for.
        float const px = left + (x + 5.F) * metre, py = top + (10.F - z) * metre;
        canvas.Triangle(px - 7.F, py + 6.F, px, py + 6.F + 2.2F * lift, px + 7.F, py + 6.F, Thrust);
        float const edge = side > 0.F ? px - 20.F : px + 20.F;
        canvas.Line(edge, py, edge - 5.F * side, py, 5.F, Thrust);
        canvas.Rectangle(px - 20.F, py - 6.F, 40.F, 12.F, true, Body);
        canvas.Line(px - 30.F, py - 9.F, px - 10.F, py - 9.F, 3.F, Text);
        canvas.Line(px + 10.F, py - 9.F, px + 30.F, py - 9.F, 3.F, Text);

        char text[96];
        std::snprintf(text, sizeof(text), "wind %+.1f m/s2      distance %.2f m", wind, std::hypot(x, z - 5.F));
        canvas.Text(text, left, 24.F, 22.F, Text);
    }

private:
    Frame frame_;
};

} // namespace

PPOKIT_COMPONENTS(DroneWatch)
PPOKIT_VIEWS(DroneView)
